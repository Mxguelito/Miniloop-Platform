"""Minimal operational audit events, kept independently of mutable domain rows."""
from datetime import UTC, datetime

from sqlalchemy import DateTime, Index, String, func
from sqlalchemy.orm import Mapped, mapped_column

from database import Base


class AuditoriaAdmin(Base):
    __tablename__ = "auditoria_admin"
    __table_args__ = (
        Index("ix_auditoria_admin_objeto_id", "objeto_tipo", "objeto_id", "id"),
        Index("ix_auditoria_admin_accion_id", "accion", "id"),
        Index("ix_auditoria_admin_accion_creado_en", "accion", "creado_en"),
        Index("ix_auditoria_admin_rol_evento_id", "actor_rol_global_evento", "id"),
        Index("ix_auditoria_admin_actor_id_id", "actor_id", "id"),
        Index("ix_auditoria_admin_consorcio_id_id", "consorcio_id", "id"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    actor_id: Mapped[int] = mapped_column(nullable=False)
    accion: Mapped[str] = mapped_column(String(50), nullable=False, index=True)
    objeto_tipo: Mapped[str] = mapped_column(String(30), nullable=False)
    objeto_id: Mapped[int] = mapped_column(nullable=False)
    consorcio_id: Mapped[int | None] = mapped_column(nullable=True, index=True)
    # Nullable for legacy or unavailable identities; never backfill with current roles.
    actor_rol_global_evento: Mapped[str | None] = mapped_column(String(30), nullable=True)
    actor_rol_consorcio_evento: Mapped[str | None] = mapped_column(String(30), nullable=True)
    creado_en: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(UTC),
        server_default=func.now(), nullable=False,
    )

