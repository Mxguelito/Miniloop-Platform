from datetime import UTC, datetime

from sqlalchemy import CheckConstraint, DateTime, String, func
from sqlalchemy.orm import Mapped, mapped_column

from database import Base


class SolicitudLegal(Base):
    __tablename__ = "solicitud_legal"
    __table_args__ = (
        CheckConstraint("estado IN ('RECIBIDA', 'EN_REVISION', 'CERRADA')", name="ck_solicitud_legal_estado"),
        CheckConstraint("tipo IN ('ACCESO', 'RECTIFICACION', 'SUPRESION', 'BAJA', 'ARREPENTIMIENTO', 'RECLAMO')", name="ck_solicitud_legal_tipo"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    referencia: Mapped[str] = mapped_column(String(36), unique=True)
    tipo: Mapped[str] = mapped_column(String(20))
    contacto: Mapped[str] = mapped_column(String(100))
    detalle: Mapped[str] = mapped_column(String(500))
    estado: Mapped[str] = mapped_column(String(20), default="RECIBIDA", server_default="RECIBIDA")
    creado_en: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(UTC), server_default=func.now(),
    )
    actualizado_en: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(UTC), server_default=func.now(),
    )
