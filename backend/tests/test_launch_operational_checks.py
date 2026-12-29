import hashlib
import json
import os
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from time import time

import pytest

from scripts.check_availability import origin, probe
from scripts.verify_backup import verify


@pytest.mark.parametrize("value", ["http://example.invalid", "https://user:pass@example.invalid",
                                  "https://example.invalid/path", "https://example.invalid?x=y"])
def test_probe_rejects_invalid_origin(value):
    with pytest.raises(ValueError):
        origin(value)


def test_probe_checks_readiness_and_rejects_redirect():
    class Handler(BaseHTTPRequestHandler):
        ready = True
        def do_GET(self):
            if self.path == "/health":
                status, payload = 200, {"status": "ok"}
            elif self.ready:
                status, payload = 200, {"status": "ready"}
            else:
                status, payload = 302, {"status": "not_ready"}
            self.send_response(status)
            if status == 302:
                self.send_header("Location", "/health")
            self.end_headers()
            self.wfile.write(json.dumps(payload).encode())
        def log_message(self, *args):
            pass
    server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
    worker = Thread(target=server.serve_forever, daemon=True)
    worker.start()
    url = f"http://127.0.0.1:{server.server_port}"
    try:
        assert all(item["ok"] for item in probe(url).values())
        Handler.ready = False
        result = probe(url)
        assert result["health"]["ok"] and not result["ready"]["ok"]
    finally:
        server.shutdown()
        server.server_close()
        worker.join()
    assert not any(item["ok"] for item in probe(url, timeout=1).values())


def test_backup_integrity_and_freshness(tmp_path):
    archive = tmp_path / "fixture.dump"
    archive.write_bytes(b"fictional backup")
    checksum = hashlib.sha256(archive.read_bytes()).hexdigest()
    now = time()
    assert verify(archive, checksum, 24, now) == {"integrity_ok": True, "freshness_ok": True}
    assert not verify(archive, "0" * 64, 24, now)["integrity_ok"]
    os.utime(archive, (now - 90000, now - 90000))
    assert not verify(archive, checksum, 24, now)["freshness_ok"]
    archive.unlink()
    assert not any(verify(archive, checksum, 24, now).values())
