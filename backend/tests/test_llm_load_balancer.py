"""Tests for LLM Load Balancer, Failover, and Endpoint Health Management."""

from __future__ import annotations

import json
import time
import pytest

from app.rag.llm import LLMEndpoint, LLMLoadBalancer, OpenAICompatLLM, build_llm
from app.rag.types import LLMError


class DummyClient:
    def __init__(self, responses: list[str | Exception]) -> None:
        self.responses = list(responses)
        self.call_count = 0

    def complete(self, system: str, user: str) -> str:
        self.call_count += 1
        if not self.responses:
            return "default response"
        next_val = self.responses.pop(0)
        if isinstance(next_val, Exception):
            raise next_val
        return next_val


def test_load_balancer_single_endpoint_success():
    client = DummyClient(["Halo dari AI!"])
    endpoint = LLMEndpoint(name="primary", client=client)
    lb = LLMLoadBalancer(endpoints=[endpoint])

    res = lb.complete("system", "user")
    assert res == "Halo dari AI!"
    assert client.call_count == 1
    assert endpoint.is_healthy is True
    assert endpoint.total_requests == 1
    assert endpoint.total_failures == 0


def test_load_balancer_failover_to_secondary():
    c1 = DummyClient([LLMError("Primary timeout")])
    c2 = DummyClient(["Jawaban dari Secondary"])

    ep1 = LLMEndpoint(name="primary", client=c1, priority=1)
    ep2 = LLMEndpoint(name="secondary", client=c2, priority=2)
    lb = LLMLoadBalancer(endpoints=[ep1, ep2], strategy="failover", cooldown_seconds=60.0)

    # First request: primary fails, secondary succeeds
    res = lb.complete("system", "user")
    assert res == "Jawaban dari Secondary"
    assert c1.call_count == 1
    assert c2.call_count == 1
    assert ep1.is_healthy is False
    assert ep1.consecutive_failures == 1
    assert ep2.is_healthy is True

    # Second request: primary is in cooldown, so secondary is called directly without touching primary
    c2.responses.append("Jawaban kedua dari Secondary")
    res2 = lb.complete("system", "user")
    assert res2 == "Jawaban kedua dari Secondary"
    assert c1.call_count == 1  # Unchanged! Did not waste time on dead primary
    assert c2.call_count == 2


def test_load_balancer_round_robin():
    c1 = DummyClient(["Respon A1", "Respon A2"])
    c2 = DummyClient(["Respon B1", "Respon B2"])

    ep1 = LLMEndpoint(name="node-1", client=c1)
    ep2 = LLMEndpoint(name="node-2", client=c2)
    lb = LLMLoadBalancer(endpoints=[ep1, ep2], strategy="round_robin")

    r1 = lb.complete("s", "u")
    r2 = lb.complete("s", "u")
    r3 = lb.complete("s", "u")
    r4 = lb.complete("s", "u")

    assert r1 == "Respon A1"
    assert r2 == "Respon B1"
    assert r3 == "Respon A2"
    assert r4 == "Respon B2"


def test_load_balancer_all_fail_raises():
    c1 = DummyClient([LLMError("Dead 1")])
    c2 = DummyClient([LLMError("Dead 2")])

    ep1 = LLMEndpoint(name="p1", client=c1)
    ep2 = LLMEndpoint(name="p2", client=c2)
    lb = LLMLoadBalancer(endpoints=[ep1, ep2])

    with pytest.raises(LLMError, match="All LLM endpoints failed"):
        lb.complete("s", "u")


def test_load_balancer_all_in_cooldown_fallback_probe():
    c1 = DummyClient(["Recovered!"])
    ep1 = LLMEndpoint(name="p1", client=c1, is_healthy=False, cooldown_until=time.time() + 100)
    lb = LLMLoadBalancer(endpoints=[ep1])

    # Even though in cooldown, it should probe earliest cooldown endpoint instead of crashing outright
    res = lb.complete("s", "u")
    assert res == "Recovered!"
    assert ep1.is_healthy is True


def test_build_llm_comma_separated_urls():
    lb = build_llm(
        base_url="https://api1.example.com/v1, https://api2.example.com/v1",
        api_key="sk-test",
        model="gpt-test",
        strategy="round_robin",
    )
    assert isinstance(lb, LLMLoadBalancer)
    assert len(lb.endpoints) == 2
    assert lb.endpoints[0].name == "primary-1"
    assert lb.endpoints[1].name == "primary-2"
    assert lb.endpoints[0].client.base_url == "https://api1.example.com/v1"
    assert lb.endpoints[1].client.base_url == "https://api2.example.com/v1"


def test_build_llm_fallback():
    lb = build_llm(
        base_url="https://primary.example.com/v1",
        api_key="sk-primary",
        model="model-primary",
        fallback_base_url="https://fallback.example.com/v1",
        fallback_api_key="sk-fallback",
        fallback_model="model-fallback",
    )
    assert isinstance(lb, LLMLoadBalancer)
    assert len(lb.endpoints) == 2
    assert lb.endpoints[0].name == "primary"
    assert lb.endpoints[0].priority == 1
    assert lb.endpoints[1].name == "fallback"
    assert lb.endpoints[1].priority == 2


def test_build_llm_json_endpoints():
    endpoints_config = [
        {"name": "us-east", "base_url": "https://east.example.com/v1", "api_key": "sk-1", "model": "m-1", "priority": 1},
        {"name": "eu-west", "base_url": "https://west.example.com/v1", "api_key": "sk-2", "model": "m-2", "priority": 2},
    ]
    lb = build_llm(
        base_url="https://default.com/v1",
        api_key="sk-default",
        model="m-default",
        endpoints_json=json.dumps(endpoints_config),
    )
    assert isinstance(lb, LLMLoadBalancer)
    assert len(lb.endpoints) == 2
    assert lb.endpoints[0].name == "us-east"
    assert lb.endpoints[1].name == "eu-west"


def test_load_balancer_status():
    ep = LLMEndpoint(name="node-1", client=DummyClient(["ok"]))
    lb = LLMLoadBalancer(endpoints=[ep])
    lb.complete("s", "u")

    status = lb.get_status()
    assert len(status) == 1
    assert status[0]["name"] == "node-1"
    assert status[0]["is_healthy"] is True
    assert status[0]["total_requests"] == 1
    assert status[0]["total_failures"] == 0


def test_load_balancer_fallback_model_adaptation():
    class DummyGoogleClient:
        def __init__(self):
            self.base_url = "https://generativelanguage.googleapis.com/v1beta/openai"
            self.model = "gemini-3.1-flash-lite"
            self.received_models = []

        def complete(self, system: str, user: str, model: str | None = None) -> str:
            self.received_models.append(model)
            return "ok from google"

    c1 = DummyClient([LLMError("9router 503")])
    c2 = DummyGoogleClient()

    ep1 = LLMEndpoint(name="primary", client=c1, priority=1)
    ep2 = LLMEndpoint(name="fallback", client=c2, priority=2)
    lb = LLMLoadBalancer(endpoints=[ep1, ep2], strategy="failover")

    # Calling with primary-specific 9router model
    res = lb.complete("system", "user", model="claude-combobasah")
    assert res == "ok from google"
    # Fallback should have used its own gemini model, not claude-combobasah!
    assert c2.received_models == ["gemini-3.1-flash-lite"]
