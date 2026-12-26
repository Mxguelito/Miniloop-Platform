import asyncio
import unittest

from core.security_headers import SecurityHeadersMiddleware


def api_response(path, response_headers=(), request_headers=(), method="GET", status=200):
    sent = []

    async def app(scope, receive, send):
        await send({"type": "http.response.start", "status": status, "headers": list(response_headers)})
        await send({"type": "http.response.body", "body": b"test"})

    async def receive():
        return {"type": "http.request"}

    async def send(message):
        sent.append(message)

    scope = {"type": "http", "method": method, "path": path, "headers": list(request_headers)}
    asyncio.run(SecurityHeadersMiddleware(app)(scope, receive, send))
    assert sent[1]["body"] == b"test"
    return dict(sent[0]["headers"])


class TestSecurityHeaders(unittest.TestCase):
    photo = [(b"content-type", b"image/webp"), (b"cache-control", b"public, max-age=60")]

    def test_private_default_including_login(self):
        for path in ("/consorcios/mios", "/auth/login", "/consorcios/1/miembros"):
            with self.subTest(path=path):
                headers = api_response(path)
                self.assertEqual(headers[b"cache-control"], b"private, no-store")
                self.assertEqual(headers[b"x-content-type-options"], b"nosniff")
                self.assertEqual(headers[b"x-frame-options"], b"DENY")
                self.assertEqual(headers[b"referrer-policy"], b"no-referrer")

    def test_explicit_no_store_preserved(self):
        self.assertEqual(api_response("/ready", [(b"cache-control", b"no-store")])[b"cache-control"], b"no-store")

    def test_only_public_photo_cache_kept(self):
        for path in ("/comercios/1/foto-perfil", "/comercios/1/productos/2/foto"):
            self.assertEqual(api_response(path, self.photo)[b"cache-control"], b"public, max-age=60")
        self.assertEqual(api_response("/consorcios/1/documentos/2", self.photo)[b"cache-control"], b"private, no-store")

    def test_credentials_prevent_public_cache(self):
        for header in ((b"authorization", b"Bearer test"), (b"cookie", b"session=test")):
            self.assertEqual(api_response("/comercios/1/foto-perfil", self.photo, [header])[b"cache-control"], b"private, no-store")

    def test_set_cookie_prevents_public_cache(self):
        self.assertEqual(api_response("/comercios/1/foto-perfil", self.photo + [(b"set-cookie", b"session=test")])[b"cache-control"], b"private, no-store")

    def test_public_only_on_successful_read(self):
        for status, method in ((403, "GET"), (404, "GET"), (200, "POST")):
            self.assertEqual(api_response("/comercios/1/foto-perfil", self.photo, method=method, status=status)[b"cache-control"], b"private, no-store")

    def test_non_image_cannot_be_cached(self):
        headers = [(b"content-type", b"application/json"), (b"cache-control", b"public, max-age=60")]
        self.assertEqual(api_response("/comercios/1/foto-perfil", headers)[b"cache-control"], b"private, no-store")

    def test_error_response_no_cache(self):
        for status in (401, 403, 422, 429):
            self.assertEqual(api_response("/consorcios/mios", status=status)[b"cache-control"], b"private, no-store")
