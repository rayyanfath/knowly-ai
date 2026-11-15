"""In-process sliding-window rate limiter.

Single-process only: with multiple workers each keeps its own counters.
Put a shared limiter (e.g. at the reverse proxy) in front for production.
"""

from __future__ import annotations

import threading
import time
from collections import defaultdict, deque
from collections.abc import Callable


class SlidingWindowLimiter:
    def __init__(self, clock: Callable[[], float] = time.monotonic, max_keys: int = 10000) -> None:
        self._clock = clock
        self._hits: dict[str, deque[float]] = defaultdict(deque)
        self._lock = threading.Lock()
        self._max_keys = max_keys
        self._ops_since_cleanup = 0

    def allow(self, key: str, limit: int, window_seconds: float) -> bool:
        now = self._clock()
        with self._lock:
            self._ops_since_cleanup += 1
            if self._ops_since_cleanup >= 500 or len(self._hits) > self._max_keys:
                self._cleanup(now, window_seconds)
                self._ops_since_cleanup = 0

            hits = self._hits[key]
            while hits and now - hits[0] >= window_seconds:
                hits.popleft()
            if len(hits) >= limit:
                return False
            hits.append(now)
            return True

    def _cleanup(self, now: float, window_seconds: float) -> None:
        """Purge empty or completely expired keys to prevent memory growth."""
        dead_keys = [k for k, q in self._hits.items() if not q or (now - q[-1] >= window_seconds)]
        for k in dead_keys:
            del self._hits[k]
