"""Protect API responses by default, retaining only the intentional public photo cache."""
import re

from starlette.datastructures import Headers, MutableHeaders

_PUBLIC_PHOTO = re.compile(
    r"/comercios/[0-9]+/(?:foto-perfil|productos/[0-9]+/foto)"
)


class SecurityHeadersMiddleware:
    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        request_headers = Headers(scope=scope)

        async def secure_send(message):
            if message["type"] == "http.response.start":
                headers = MutableHeaders(scope=message)
                cache = headers.get("cache-control", "")
                directives = {part.strip().lower() for part in cache.split(",")}
                public_photo = (
                    scope["method"] in {"GET", "HEAD"}
                    and message["status"] == 200
                    and _PUBLIC_PHOTO.fullmatch(scope["path"]) is not None
                    and "authorization" not in request_headers
                    and "cookie" not in request_headers
                    and "set-cookie" not in headers
                    and headers.get("content-type") == "image/webp"
                    and "public" in directives
                    and "private" not in directives
                    and "no-store" not in directives
                )
                if not public_photo:
                    # Keep stricter directives already declared by individual routes.
                    if "no-store" not in directives or "public" in directives:
                        headers["Cache-Control"] = "private, no-store"
                headers["X-Content-Type-Options"] = "nosniff"
                headers["X-Frame-Options"] = "DENY"
                headers["Referrer-Policy"] = "no-referrer"
            await send(message)

        await self.app(scope, receive, secure_send)
