import threading
import time
from collections import defaultdict, deque
from flask import current_app, request


class SlidingWindowRateLimiter:
    """Thread-safe in-memory sliding-window rate limiter keyed by (scope, client_ip)."""

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._hits: dict[tuple[str, str], deque[float]] = defaultdict(deque)

    def check_and_record(self, scope: str, client_ip: str, max_requests: int, window_seconds: int) -> tuple[bool, int]:
        now = time.monotonic()
        cutoff = now - window_seconds
        key = (scope, client_ip)
        with self._lock:
            bucket = self._hits[key]
            while bucket and bucket[0] <= cutoff:
                bucket.popleft()
            if len(bucket) >= max_requests:
                retry_after = max(1, int(window_seconds - (now - bucket[0])))
                return False, retry_after
            bucket.append(now)
            return True, 0

    def reset(self) -> None:
        with self._lock:
            self._hits.clear()


rate_limiter = SlidingWindowRateLimiter()


def get_client_ip() -> str:
    return (request.remote_addr or "unknown").strip()


def enforce_public_rate_limit(scope: str) -> tuple[bool, int]:
    max_requests = max(1, int(current_app.config.get("PUBLIC_RATE_LIMIT_MAX_REQUESTS", 5)))
    window_seconds = max(1, int(current_app.config.get("PUBLIC_RATE_LIMIT_WINDOW_SECONDS", 300)))
    client_ip = get_client_ip()
    allowed, retry_after = rate_limiter.check_and_record(scope, client_ip, max_requests, window_seconds)
    if not allowed:
        current_app.logger.warning(
            "ANTI_SPAM_RATE_LIMIT scope=%s ip=%s path=%s retry_after=%s",
            scope,
            client_ip,
            request.path,
            retry_after,
        )
    return allowed, retry_after
