"""OpenAI-compatible chat completion client with timeout, bounded retry, and load balancing."""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass, field
import json
import logging
import time
from typing import Any, Protocol

from app.rag.types import LLMError

logger = logging.getLogger(__name__)


class LLMClient(Protocol):
    def complete(self, system: str, user: str | list[dict[str, Any]], model: str | None = None) -> str: ...
    def complete_vision(
        self, system: str, prompt: str, image_bytes: bytes, mime_type: str = "image/png", model: str | None = None
    ) -> str: ...


class OpenAICompatLLM:
    _TRANSIENT_STATUS = {408, 409, 429, 500, 502, 503, 504}

    def __init__(
        self,
        base_url: str,
        api_key: str,
        model: str,
        timeout: float = 60.0,
        max_retries: int = 2,
        temperature: float = 0.0,
        fallback_models: list[str] | None = None,
    ) -> None:
        import httpx

        self._httpx = httpx
        self.base_url = base_url.rstrip("/")
        self.api_key = api_key
        self.model = model
        self.timeout = timeout
        self.max_retries = max_retries
        self.temperature = temperature
        self._fallback_models = fallback_models if fallback_models is not None else self.DEFAULT_FALLBACK_MODELS
        self._client = httpx.Client(
            base_url=self.base_url,
            headers={"Authorization": f"Bearer {api_key}"},
            timeout=timeout,
        )

    DEFAULT_FALLBACK_MODELS = [
        "claude-combobasah",
        "mantap",
        "ag/gemini-3.8-flash",
        "ag/gemini-3.8-flash-high",
    ]

    def complete(self, system: str, user: str | list[dict[str, Any]], model: str | None = None) -> str:
        # If this endpoint is Google Generative Language API, enforce gemini-compatible models
        if "generativelanguage.googleapis.com" in self.base_url:
            candidate = model if (model and model.startswith("gemini")) else self.model
            models_to_try = [candidate]
            for fb in (self._fallback_models or ["gemini-flash-latest", "gemini-pro-latest"]):
                if fb not in models_to_try:
                    models_to_try.append(fb)
        else:
            primary_model = model or self.model
            models_to_try = [primary_model]
            for fb in self._fallback_models:
                if fb not in models_to_try:
                    models_to_try.append(fb)

        last_exc: Exception | None = None
        for current_model in models_to_try:
            payload = {
                "model": current_model,
                "temperature": self.temperature,
                "max_tokens": 1500,
                "messages": [
                    {"role": "system", "content": system},
                    {"role": "user", "content": user},
                ],
                "stream": False,
            }
            last_reason = "unknown"
            for attempt in range(self.max_retries + 1):
                try:
                    resp = self._client.post("/chat/completions", json=payload)
                    if resp.status_code in self._TRANSIENT_STATUS:
                        last_reason = f"status {resp.status_code}"
                    elif resp.status_code >= 400:
                        last_reason = f"status {resp.status_code}"
                        # Non-transient on this model (e.g. 401 token expired or 404), break to try next fallback model
                        break
                    else:
                        content: str | None = None
                        try:
                            data = resp.json()
                            if isinstance(data, dict) and "choices" in data and len(data["choices"]) > 0:
                                c = data["choices"][0].get("message", {}).get("content")
                                if isinstance(c, str) and c.strip():
                                    content = c
                        except Exception:
                            pass

                        if content is None:
                            # Try parsing as SSE lines if provider returned streaming chunks
                            raw_text = resp.text.strip()
                            if "data:" in raw_text:
                                parts: list[str] = []
                                for line in raw_text.split("\n"):
                                    line = line.strip()
                                    if line.startswith("data:") and not line.startswith("data: [DONE]"):
                                        chunk_str = line[5:].strip()
                                        try:
                                            chunk_json = json.loads(chunk_str)
                                            delta = chunk_json.get("choices", [{}])[0].get("delta", {})
                                            dc = delta.get("content")
                                            if dc:
                                                parts.append(dc)
                                        except Exception:
                                            continue
                                if parts:
                                    content = "".join(parts).strip()

                        if not content:
                            last_reason = "empty or unparseable response"
                            break
                        return content
                except (self._httpx.TimeoutException, self._httpx.TransportError) as exc:
                    last_reason = f"network or timeout ({exc})"
                except (KeyError, IndexError, ValueError) as exc:
                    last_reason = f"malformed response ({exc})"
                    break

                if attempt < self.max_retries:
                    time.sleep(min(0.25 * (2**attempt), 1.0))

            logger.warning(
                "model_attempt_failed",
                extra={"ctx": {"model": current_model, "reason": last_reason, "endpoint": self.base_url}},
            )
            last_exc = LLMError(f"Model {current_model} failed: {last_reason}")

        raise last_exc or LLMError("All LLM candidate models failed.")

    def complete_vision(
        self, system: str, prompt: str, image_bytes: bytes, mime_type: str = "image/png", model: str | None = None
    ) -> str:
        import base64
        b64 = base64.b64encode(image_bytes).decode("ascii")
        user_content: list[dict[str, Any]] = [
            {"type": "text", "text": prompt},
            {
                "type": "image_url",
                "image_url": {
                    "url": f"data:{mime_type};base64,{b64}"
                }
            }
        ]
        return self.complete(system, user_content, model=model)


@dataclass
class LLMEndpoint:
    name: str
    client: LLMClient
    priority: int = 1
    weight: int = 1
    is_healthy: bool = True
    consecutive_failures: int = 0
    cooldown_until: float = 0.0
    total_requests: int = 0
    total_failures: int = 0

    def is_available(self, current_time: float | None = None) -> bool:
        if current_time is None:
            current_time = time.time()
        return self.is_healthy and current_time >= self.cooldown_until

    def record_success(self) -> None:
        self.is_healthy = True
        self.consecutive_failures = 0
        self.total_requests += 1

    def record_failure(self, cooldown_seconds: float) -> None:
        self.consecutive_failures += 1
        self.total_failures += 1
        self.total_requests += 1
        self.cooldown_until = time.time() + cooldown_seconds
        self.is_healthy = False


class LLMLoadBalancer:
    """Load balancer and failover router for multiple LLM endpoints."""

    def __init__(
        self,
        endpoints: list[LLMEndpoint],
        strategy: str = "failover",  # "failover" or "round_robin"
        cooldown_seconds: float = 30.0,
        on_endpoint_failure: Callable[[str, str], None] | None = None,
    ) -> None:
        if not endpoints:
            raise ValueError("LLMLoadBalancer requires at least one LLMEndpoint.")
        self.endpoints = endpoints
        self.strategy = strategy
        self.cooldown_seconds = cooldown_seconds
        self._on_endpoint_failure = on_endpoint_failure
        self._rr_index = 0

    def get_status(self) -> list[dict[str, Any]]:
        now = time.time()
        return [
            {
                "name": ep.name,
                "priority": ep.priority,
                "weight": ep.weight,
                "is_healthy": ep.is_healthy,
                "is_available": ep.is_available(now),
                "consecutive_failures": ep.consecutive_failures,
                "cooldown_remaining_sec": max(0.0, round(ep.cooldown_until - now, 1)),
                "total_requests": ep.total_requests,
                "total_failures": ep.total_failures,
            }
            for ep in self.endpoints
        ]

    def _select_candidates(self) -> list[LLMEndpoint]:
        now = time.time()
        available = [ep for ep in self.endpoints if ep.is_available(now)]

        if not available:
            logger.warning(
                "All %d LLM endpoints are in cooldown. Attempting earliest cooldown endpoint as failover probe.",
                len(self.endpoints),
            )
            return sorted(self.endpoints, key=lambda ep: ep.cooldown_until)

        if self.strategy == "round_robin":
            idx = self._rr_index % len(available)
            self._rr_index = (self._rr_index + 1) % len(available)
            return available[idx:] + available[:idx]

        # Default: failover by priority (lowest number = highest priority), then weight (higher = preferred)
        return sorted(available, key=lambda ep: (ep.priority, -ep.weight))

    def complete(self, system: str, user: str | list[dict[str, Any]], model: str | None = None) -> str:
        candidates = self._select_candidates()
        last_error: Exception | None = None

        for endpoint in candidates:
            try:
                # If endpoint is a secondary/fallback provider and the requested model was specific
                # to another provider (e.g. 9router model sent to Gemini), use endpoint's configured model
                req_model = model
                if endpoint.priority > 1 and hasattr(endpoint.client, "base_url"):
                    base = getattr(endpoint.client, "base_url", "")
                    if "generativelanguage.googleapis.com" in base and req_model and not req_model.startswith("gemini"):
                        req_model = getattr(endpoint.client, "model", None)

                logger.info("Routing LLM request to endpoint '%s' (model: %s)", endpoint.name, req_model or "default")
                if req_model is not None:
                    try:
                        result = endpoint.client.complete(system, user, model=req_model)
                    except TypeError:
                        result = endpoint.client.complete(system, user)
                else:
                    result = endpoint.client.complete(system, user)
                endpoint.record_success()
                return result
            except LLMError as exc:
                last_error = exc
                endpoint.record_failure(self.cooldown_seconds)
                logger.warning(
                    "LLM endpoint '%s' failed (%s). Failing over to next available endpoint...",
                    endpoint.name,
                    exc,
                )
                if self._on_endpoint_failure is not None:
                    try:
                        self._on_endpoint_failure(endpoint.name, str(exc))
                    except Exception:
                        pass
            except Exception as exc:
                last_error = exc
                endpoint.record_failure(self.cooldown_seconds)
                logger.error(
                    "Unexpected error on LLM endpoint '%s': %s",
                    endpoint.name,
                    exc,
                )
                if self._on_endpoint_failure is not None:
                    try:
                        self._on_endpoint_failure(endpoint.name, f"{type(exc).__name__}: {exc}")
                    except Exception:
                        pass

        raise LLMError(f"All LLM endpoints failed. Last error: {last_error}")

    def complete_vision(
        self, system: str, prompt: str, image_bytes: bytes, mime_type: str = "image/png", model: str | None = None
    ) -> str:
        import base64
        b64 = base64.b64encode(image_bytes).decode("ascii")
        user_content: list[dict[str, Any]] = [
            {"type": "text", "text": prompt},
            {
                "type": "image_url",
                "image_url": {
                    "url": f"data:{mime_type};base64,{b64}"
                }
            }
        ]
        return self.complete(system, user_content, model=model)


def build_llm(
    base_url: str,
    api_key: str,
    model: str,
    timeout: float = 60.0,
    max_retries: int = 2,
    temperature: float = 0.0,
    endpoints_json: str | None = None,
    fallback_base_url: str | None = None,
    fallback_api_key: str | None = None,
    fallback_model: str | None = None,
    strategy: str = "failover",
    cooldown_seconds: float = 30.0,
    on_endpoint_failure: Callable[[str, str], None] | None = None,
) -> LLMClient:
    """Build an LLMClient (with Load Balancer and Failover capability)."""
    endpoints: list[LLMEndpoint] = []

    if endpoints_json and endpoints_json.strip():
        try:
            parsed = json.loads(endpoints_json)
            if isinstance(parsed, list):
                for idx, item in enumerate(parsed):
                    if not isinstance(item, dict):
                        continue
                    item_base = item.get("base_url") or base_url
                    item_key = item.get("api_key") or api_key
                    item_model = item.get("model") or model
                    item_timeout = float(item.get("timeout", timeout))
                    item_retries = int(item.get("max_retries", max_retries))
                    item_temp = float(item.get("temperature", temperature))
                    name = item.get("name") or f"endpoint-{idx + 1}"
                    priority = int(item.get("priority", 1))
                    weight = int(item.get("weight", 1))

                    client = OpenAICompatLLM(
                        base_url=item_base,
                        api_key=item_key,
                        model=item_model,
                        timeout=item_timeout,
                        max_retries=item_retries,
                        temperature=item_temp,
                    )
                    endpoints.append(
                        LLMEndpoint(
                            name=name,
                            client=client,
                            priority=priority,
                            weight=weight,
                        )
                    )
        except Exception as exc:
            logger.error("Failed to parse LLM_ENDPOINTS_JSON: %s", exc)

    if not endpoints:
        urls = [u.strip() for u in base_url.split(",") if u.strip()]
        for idx, url in enumerate(urls):
            client = OpenAICompatLLM(
                base_url=url,
                api_key=api_key,
                model=model,
                timeout=timeout,
                max_retries=max_retries,
                temperature=temperature,
            )
            name = f"primary-{idx + 1}" if len(urls) > 1 else "primary"
            endpoints.append(
                LLMEndpoint(
                    name=name,
                    client=client,
                    priority=1,
                    weight=1,
                )
            )

    if fallback_base_url and fallback_base_url.strip():
        fb_urls = [u.strip() for u in fallback_base_url.split(",") if u.strip()]
        for idx, fb_url in enumerate(fb_urls):
            fb_client = OpenAICompatLLM(
                base_url=fb_url,
                api_key=fallback_api_key or api_key,
                model=fallback_model or model,
                timeout=timeout,
                max_retries=max_retries,
                temperature=temperature,
                fallback_models=[],  # Don't try primary's model names on the fallback provider
            )
            name = f"fallback-{idx + 1}" if len(fb_urls) > 1 else "fallback"
            endpoints.append(
                LLMEndpoint(
                    name=name,
                    client=fb_client,
                    priority=2,
                    weight=1,
                )
            )

    return LLMLoadBalancer(
        endpoints=endpoints,
        strategy=strategy,
        cooldown_seconds=cooldown_seconds,
        on_endpoint_failure=on_endpoint_failure,
    )
