from datetime import datetime
from sqlalchemy import ForeignKey, String, Text, DateTime, CheckConstraint, func
from sqlalchemy.orm import Mapped, mapped_column
from database import Base


class SolicitudConsorcio(Base):
    __tablename__ = "solicitudes_consorcio"
    __table_args__ = (CheckConstraint("estado IN ('PENDIENTE', 'EN_PROCESO', 'RESUELTA')", name="chk_solicitud_estado"),)
    id: Mapped[int] = mapped_column(primary_key=True)
    consorcio_id: Mapped[int] = mapped_column(ForeignKey("consorcios.id"), index=True)
    usuario_id: Mapped[int] = mapped_column(ForeignKey("usuarios.id"))
    titulo: Mapped[str] = mapped_column(String(150))
    descripcion: Mapped[str] = mapped_column(Text)
    categoria: Mapped[str] = mapped_column(String(30))
    estado: Mapped[str] = mapped_column(String(20), server_default="PENDIENTE")
    respuesta: Mapped[str | None] = mapped_column(Text)
    actualizado_por: Mapped[int | None] = mapped_column(ForeignKey("usuarios.id"))
    creado_en: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    actualizado_en: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())
