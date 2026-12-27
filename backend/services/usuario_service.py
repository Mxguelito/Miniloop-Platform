from fastapi import HTTPException, status
from time import time
import logging
from core.config import obtener_configuracion
from core.admin_mfa import estado_intentos, paso_valido
from pwdlib import PasswordHash
from sqlalchemy.orm import Session

from core.security import crear_access_token
from repositories.usuario_repository import UsuarioRepository
from schemas.usuario import UsuarioCreate, UsuarioUpdate
from schemas.auth_schema import LoginRequest
from models.usuario import Usuario


password_hash = PasswordHash.recommended()
logger = logging.getLogger("miniloop.security")


class UsuarioService:

    def __init__(self, db: Session):
        self.repository = UsuarioRepository(db)

    def crear(self, data: UsuarioCreate) -> Usuario:

        usuario_existente = self.repository.buscar_por_email(data.email)

        if usuario_existente:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="El email ya está registrado"
            )

        hashed_password = password_hash.hash(data.password)

        return self.repository.crear(
            nombre=data.nombre,
            email=data.email,
            password_hash=hashed_password
        )

    def login(self, data: LoginRequest) -> dict:

        usuario = self.repository.buscar_por_email(data.email)

        if not usuario:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Email o contraseña incorrectos"
            )

        password_correcta = password_hash.verify(
            data.password,
            usuario.password_hash
        )

        if not password_correcta:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Email o contraseña incorrectos"
            )

        if usuario.estado != "ACTIVO":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Usuario inactivo"
            )

        config = obtener_configuracion()
        if config.admin_mfa_required and usuario.rol_global == "SUPER_ADMIN":
            seed = config.admin_mfa_secrets.get(usuario.id)
            if seed is None:
                raise HTTPException(403, "La cuenta administrativa requiere configuración de seguridad")
            if not data.codigo_mfa:
                raise HTTPException(403, "Se requiere código de autenticación")
            # Serialize verification and persist both failures and successful consumption.
            hash_verificado = usuario.password_hash
            usuario = self.repository.bloquear_para_mfa(usuario.id)
            if (usuario is None or usuario.estado != "ACTIVO"
                    or usuario.rol_global != "SUPER_ADMIN" or usuario.password_hash != hash_verificado):
                raise HTTPException(401, "Volvé a iniciar sesión")
            now = int(time())
            window, count = estado_intentos(now, usuario.mfa_attempt_window, usuario.mfa_attempt_count)
            if count >= 5:
                raise HTTPException(429, "Demasiados intentos. Esperá unos minutos.")
            step = paso_valido(seed, data.codigo_mfa, now, usuario.mfa_last_step)
            usuario.mfa_attempt_window = window
            usuario.mfa_attempt_count = count + 1
            if step is not None:
                usuario.mfa_last_step = step
            uid = usuario.id
            version = usuario.session_version
            self.repository.confirmar_mfa()
            logger.info("admin_mfa_result user_id=%s success=%s", uid, step is not None)
            if step is None:
                raise HTTPException(403, "Código de autenticación inválido o ya utilizado")
            access_token = crear_access_token(uid, admin_mfa_seed=seed, session_version=version)
        else:
            access_token = crear_access_token(usuario.id, session_version=usuario.session_version)

        return {
            "access_token": access_token,
            "token_type": "bearer",
            "usuario": usuario
        }

    def listar(self) -> list[Usuario]:
        return self.repository.listar()


        # =========================
    # ACTUALIZAR MI PERFIL
    # =========================

    def actualizar_perfil(
        self,
        usuario: Usuario,
        data: UsuarioUpdate
    ) -> Usuario:

        usuario_con_email = (
            self.repository.buscar_por_email(data.email)
        )

        if (
            usuario_con_email
            and usuario_con_email.id != usuario.id
        ):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="El email ya está registrado"
            )

        return self.repository.actualizar_perfil(
            usuario=usuario,
            nombre=data.nombre,
            email=data.email
        )
