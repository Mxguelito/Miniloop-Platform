"""TOTP verification for individually provisioned privileged accounts (RFC 6238)."""
import base64
import binascii
import hashlib
import hmac
import json
import re
import struct


def cargar_secretos(raw: str) -> dict[int, bytes]:
    """Reject malformed, duplicate or shared secrets without printing them."""
    def unique(pairs):
        result = {}
        for key, value in pairs:
            if key in result:
                raise ValueError("duplicate")
            result[key] = value
        return result

    try:
        entries = json.loads(raw, object_pairs_hook=unique)
        if not isinstance(entries, dict):
            raise ValueError
        result = {}
        for uid, seed in entries.items():
            if not re.fullmatch(r"[1-9][0-9]{0,9}", uid) or not isinstance(seed, str):
                raise ValueError
            if not re.fullmatch(r"[A-Z2-7]{32}", seed):
                raise ValueError
            key = base64.b32decode(seed)
            if key in result.values():
                raise ValueError
            result[int(uid)] = key
        return result
    except (ValueError, TypeError, binascii.Error):
        raise ValueError("SUPER_ADMIN_MFA_SECRETS inválido") from None


def codigo_totp(seed: bytes, step: int) -> str:
    digest = hmac.new(seed, struct.pack(">Q", step), hashlib.sha1).digest()
    offset = digest[-1] & 15
    number = struct.unpack(">I", digest[offset:offset + 4])[0] & 0x7fffffff
    return f"{number % 1000000:06d}"


def paso_valido(seed: bytes, code: str, now: int, last_step: int | None) -> int | None:
    if not re.fullmatch(r"[0-9]{6}", code):
        return None
    step = now // 30
    # At most one prior window for transmission delay; no future codes.
    for candidate in (step, step - 1):
        if candidate >= 0 and (last_step is None or candidate > last_step):
            if hmac.compare_digest(codigo_totp(seed, candidate), code):
                return candidate
    return None


def marca_sesion(seed: bytes, uid: int, signing_key: str) -> str:
    # Bind the MFA claim to this account and its current seed without exposing it.
    return hmac.new(signing_key.encode(), b"miniloop-admin-mfa:" + str(uid).encode() + b":" + seed,
                    hashlib.sha256).hexdigest()


def estado_intentos(now: int, window: int | None, count: int | None) -> tuple[int, int]:
    # Five-minute fixed window; protect across workers using a DB row lock.
    current = now // 300
    if window is not None and window >= current:
        return window, count or 0
    return current, 0
