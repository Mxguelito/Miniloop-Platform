"""Minimal operational audit events, kept independently of mutable domain rows."""
from datetime import UTC, datetime

from sqlalchemy import DateTime, Index, String, func
from sqlalchemy.orm import Mapped, mapped_column

from database import Base


class AuditoriaAdmin(Base):
    __tablename__ = "auditoria_admin"
    __table_args__ = (Index("ix_auditoria_admin_accion_creado_en", "accion", "creado_en"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    actor_id: Mapped[int] = mapped_column(nullable=False)
    accion: Mapped[str] = mapped_column(String(50), nullable=False, index=True)
    objeto_tipo: Mapped[str] = mapped_column(String(30), nullable=False)
    objeto_id: Mapped[int] = mapped_column(nullable=False)
    consorcio_id: Mapped[int | None] = mapped_column(nullable=True, index=True)
    creado_en: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(UTC),
        server_default=func.now(), nullable=False,
    )

