"""Read-only external probe; no authorization or response content in output."""
import argparse
import json
import sys
from time import monotonic
from urllib.parse import urlsplit
from urllib.request import HTTPRedirectHandler, build_opener


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


def origin(value):
    parsed = urlsplit(value)
    local = parsed.hostname in {"localhost", "127.0.0.1", "::1"}
    if (parsed.scheme != "https" and not (local and parsed.scheme == "http")
            or not parsed.hostname or parsed.username is not None or parsed.password is not None
            or parsed.path not in {"", "/"} or parsed.query or parsed.fragment):
        raise ValueError("Use an HTTPS origin without credentials, path or query.")
    _ = parsed.port
    return value.rstrip("/")


def probe(base, timeout=5):
    base = origin(base)
    if not 0 < timeout <= 30:
        raise ValueError("Timeout must be between 0 and 30 seconds.")
    opener = build_opener(NoRedirect())
    results = {}
    for endpoint, expected in (("health", "ok"), ("ready", "ready")):
        start = monotonic()
        try:
            with opener.open(f"{base}/{endpoint}", timeout=timeout) as response:
                body = json.loads(response.read(4097))
                ok = response.status == 200 and isinstance(body, dict) and body.get("status") == expected
        except (OSError, ValueError, TypeError):
            ok = False
        results[endpoint] = {"ok": ok, "elapsed_ms": round((monotonic() - start) * 1000)}
    return results


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("origin")
    parser.add_argument("--timeout", type=float, default=5)
    args = parser.parse_args()
    try:
        result = probe(args.origin, args.timeout)
    except ValueError:
        print("Invalid probe configuration.", file=sys.stderr)
        return 2
    print(json.dumps(result))
    return 0 if all(r["ok"] for r in result.values()) else 1


if __name__ == "__main__":
    raise SystemExit(main())
