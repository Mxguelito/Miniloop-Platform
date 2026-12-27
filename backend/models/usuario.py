from typing import TYPE_CHECKING

from sqlalchemy import String, LargeBinary, BigInteger, Integer
from sqlalchemy.orm import Mapped, mapped_column, relationship

from database import Base

if TYPE_CHECKING:
    from models.pedido import Pedido


class Usuario(Base):
    __tablename__ = "usuarios"

    id: Mapped[int] = mapped_column(
        primary_key=True,
    )

    nombre: Mapped[str] = mapped_column(
        String(100),
        nullable=False
    )

    email: Mapped[str] = mapped_column(
        String(150),
        unique=True,
        nullable=False,
        index=True
    )

    password_hash: Mapped[str] = mapped_column(
        String(255),
        nullable=False
    )

    estado: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
        default="ACTIVO"
    )

    # =========================
    # ROL GLOBAL DE PLATAFORMA
    # =========================
    #
    # USUARIO:
    # usuario normal de MiniLoop.
    #
    # SUPER_ADMIN:
    # administrador global de la plataforma.
    #
    # Este rol no reemplaza los roles de
    # comercio o repartidor.

    rol_global: Mapped[str] = mapped_column(
        String(30),
        nullable=False,
        default="USUARIO",
        server_default="USUARIO"
    )

    # Revocation epoch: changes invalidate all previously issued access tokens.
    session_version: Mapped[int] = mapped_column(BigInteger, nullable=False, default=0, server_default="0")

    # Only counters, never a TOTP seed or code.
    mfa_last_step: Mapped[int | None] = mapped_column(BigInteger, nullable=True)
    mfa_attempt_window: Mapped[int | None] = mapped_column(BigInteger, nullable=True)
    mfa_attempt_count: Mapped[int | None] = mapped_column(Integer, nullable=True)

    foto_perfil: Mapped[bytes | None] = mapped_column(LargeBinary, nullable=True, deferred=True)

    @property
    def avatar(self) -> str | None:
        from base64 import b64encode
        return b64encode(self.foto_perfil).decode('ascii') if self.foto_perfil else None

    pedidos: Mapped[list["Pedido"]] = relationship(
        "Pedido",
        back_populates="usuario"
    )
