"""Check a local backup against a separately trusted SHA-256 and age limit."""
import argparse
import hashlib
import hmac
import json
import math
from pathlib import Path
import re
from time import time


def verify(path, expected_sha256, max_age_hours, now=None):
    if not re.fullmatch(r"[0-9a-fA-F]{64}", expected_sha256):
        raise ValueError("Invalid expected SHA-256.")
    if not math.isfinite(max_age_hours) or max_age_hours <= 0:
        raise ValueError("Invalid maximum age.")
    path = Path(path)
    if not path.is_file():
        return {"integrity_ok": False, "freshness_ok": False}
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        before = path.stat()
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(chunk)
        after = path.stat()
    stable = (before.st_size, before.st_mtime_ns, before.st_ino) == (after.st_size, after.st_mtime_ns, after.st_ino)
    age = (time() if now is None else now) - after.st_mtime
    return {"integrity_ok": stable and after.st_size > 0 and hmac.compare_digest(digest.hexdigest(), expected_sha256.lower()),
            "freshness_ok": stable and 0 <= age <= max_age_hours * 3600}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("file")
    parser.add_argument("expected_sha256")
    parser.add_argument("--max-age-hours", type=float, default=24)
    args = parser.parse_args()
    try:
        result = verify(args.file, args.expected_sha256, args.max_age_hours)
    except (OSError, ValueError):
        print('{"integrity_ok": false, "freshness_ok": false}')
        return 2
    print(json.dumps(result))
    return 0 if all(result.values()) else 1


if __name__ == "__main__":
    raise SystemExit(main())
