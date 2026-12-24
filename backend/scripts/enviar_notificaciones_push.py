"""Optional Web Push worker: python -m scripts.enviar_notificaciones_push [--once]."""
import argparse
import os
import time

from database import SessionLocal
from services.push_service import configuracion, procesar_uno

# Never log provider requests/responses, which can contain sensitive endpoint URLs.
def crear_emisor():
    import requests
    from pywebpush import webpush, WebPushException

    class SinRedirecciones(requests.Session):
        def request(self, method, url, **kwargs):
            kwargs["allow_redirects"] = False
            return super().request(method, url, **kwargs)

    private = os.getenv("MINILOOP_VAPID_PRIVATE_KEY")
    subject = os.getenv("MINILOOP_VAPID_SUBJECT")
    if not configuracion()["habilitado"] or not private or not subject or not subject.startswith("mailto:"):
        raise RuntimeError("Push no configurado; se necesitan clave VAPID privada y correo de contacto.")
    session = SinRedirecciones()
    session.trust_env = False

    def enviar(sub):
        try:
            response = webpush(
                subscription_info={"endpoint": sub.endpoint, "keys": {"p256dh": sub.p256dh, "auth": sub.auth}},
                data='{"type":"activity"}',
                vapid_private_key=private, vapid_claims={"sub": subject},
                ttl=300, timeout=5, requests_session=session)
            return response.status_code
        except WebPushException as exc:
            return exc.response.status_code if exc.response is not None else 503

    return enviar


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--once", action="store_true")
    args = parser.parse_args()
    enviar = crear_emisor()
    while True:
        for _ in range(50):
            with SessionLocal() as db:
                if not procesar_uno(db, enviar):
                    break
        if args.once:
            break
        time.sleep(5)


if __name__ == "__main__":
    main()
