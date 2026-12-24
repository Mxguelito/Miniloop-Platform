"""No subscription secrets in responses or logs; send only generic notices."""
import base64
import hashlib
import os
import re
from datetime import datetime, timedelta, timezone
from urllib.parse import urlsplit

from fastapi import HTTPException
from sqlalchemy import select, delete, func
from sqlalchemy.exc import IntegrityError
from models.usuario import Usuario
from models.push import PushSuscripcion as S, PushEnvio as E
from models.notificacion import Notificacion as N
from services.notificacion_service import visible


def ahora():
    return datetime.now(timezone.utc)


def clave_valida(value, size):
    if not re.fullmatch(r"[A-Za-z0-9_-]+", value):
        return False
    try:
        raw = base64.urlsafe_b64decode(value + "=" * (-len(value) % 4))
        return len(raw) == size and (size != 65 or raw[0] == 4)
    except (ValueError, TypeError):
        return False


def endpoint_valido(endpoint):
    # Capture only known browser push services, never arbitrary user URLs.
    try:
        u = urlsplit(endpoint)
        host = u.hostname or ""
        return (u.scheme == "https" and u.netloc == host and not u.fragment
                and bool(u.path.strip("/")) and not any(c.isspace() or ord(c) < 32 for c in endpoint)
                and (host in {"fcm.googleapis.com", "updates.push.services.mozilla.com", "web.push.apple.com"}
                     or bool(re.fullmatch(r"[a-z0-9-]+\.push\.apple\.com", host))))
    except ValueError:
        return False


def configuracion():
    key = os.getenv("MINILOOP_VAPID_PUBLIC_KEY", "")
    enabled = os.getenv("MINILOOP_PUSH_ENABLED") == "1" and clave_valida(key, 65)
    return {"habilitado": enabled, "clave_publica": key if enabled else None}


def huella(endpoint):
    return hashlib.sha256(endpoint.encode()).hexdigest()


def suscribir(db, usuario_id, endpoint, p256dh, auth):
    if not configuracion()["habilitado"]:
        raise HTTPException(503, "Notificaciones push aún no habilitadas")
    if not endpoint_valido(endpoint) or not clave_valida(p256dh, 65) or not clave_valida(auth, 16):
        raise HTTPException(422, "Suscripción de navegador inválida")
    # Serialize same-user registrations so the device limit cannot be raced.
    db.scalar(select(Usuario.id).where(Usuario.id == usuario_id).with_for_update())
    row = db.scalar(select(S).where(S.huella == huella(endpoint)).with_for_update())
    if row and row.usuario_id != usuario_id:
        raise HTTPException(409, "Desactivá la suscripción anterior de este navegador")
    if not row:
        db.execute(delete(S).where(S.usuario_id == usuario_id, S.vence_en <= ahora()))
        if db.scalar(select(func.count()).select_from(S).where(S.usuario_id == usuario_id)) >= 5:
            raise HTTPException(409, "Ya tenés cinco dispositivos activos")
        row = S(usuario_id=usuario_id, huella=huella(endpoint), endpoint=endpoint)
        db.add(row)
    row.p256dh, row.auth = p256dh, auth
    row.vence_en = ahora() + timedelta(days=30)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "La suscripción cambió; volvé a intentarlo")


def desuscribir(db, usuario_id, endpoint):
    db.execute(delete(S).where(S.usuario_id == usuario_id, S.huella == huella(endpoint)))
    db.commit()


def estado(db, usuario_id, endpoint):
    return bool(db.scalar(select(S.id).where(S.usuario_id == usuario_id,
        S.huella == huella(endpoint), S.vence_en > ahora())))


def procesar_uno(db, enviar):
    """Run a single bounded delivery attempt. Sender returns HTTP status or raises.
    Lock queue entry until commit; retries are at-least-once, not exactly-once.
    """
    instante = ahora()
    job = db.scalar(select(E).where(E.proximo_intento <= instante)
                    .order_by(E.proximo_intento).limit(1).with_for_update(skip_locked=True))
    if not job:
        db.rollback()
        return False
    sub = db.get(S, job.suscripcion_id)
    n = db.get(N, job.notificacion_id)
    if (not sub or not n or sub.usuario_id != n.usuario_id or
        not db.scalar(select(Usuario.id).where(Usuario.id == sub.usuario_id, Usuario.estado == "ACTIVO")) or
        not db.scalar(select(N.id).where(N.id == n.id, visible(sub.usuario_id), N.leida_en.is_(None))) or
        not endpoint_valido(sub.endpoint) or
        db.scalar(select(S.id).where(S.id == sub.id, S.vence_en > instante)) is None or
        db.scalar(select(N.id).where(N.id == n.id, N.creada_en > instante-timedelta(hours=24))) is None):
        db.delete(job)
        db.commit()
        return True
    try:
        status = enviar(sub)
    except Exception:
        status = 503  # Never log endpoints, keys or provider errors.
    if status in (404, 410):
        db.delete(job)
        db.flush()
        db.delete(sub)
    elif 200 <= status < 300 or status in (400, 413) or job.intentos >= 4:
        db.delete(job)
    else:
        job.intentos += 1
        job.proximo_intento = instante + timedelta(minutes=2 ** job.intentos)
    db.commit()
    return True
