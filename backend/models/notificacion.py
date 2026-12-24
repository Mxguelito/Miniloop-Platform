"""Persistent operational notifications and cross-device read receipts."""
from datetime import datetime
from sqlalchemy import DateTime, ForeignKey, Index, String, func
from sqlalchemy.orm import Mapped, mapped_column
from database import Base


class Notificacion(Base):
    __tablename__ = "notificaciones"
    __table_args__ = (Index("ix_notificaciones_usuario_id_id", "usuario_id", "id"),)
    id: Mapped[int] = mapped_column(primary_key=True)
    usuario_id: Mapped[int] = mapped_column(ForeignKey("usuarios.id", ondelete="CASCADE"))
    area: Mapped[str] = mapped_column(String(20))
    alcance: Mapped[str] = mapped_column(String(24))
    recurso_id: Mapped[int]
    titulo: Mapped[str] = mapped_column(String(120))
    detalle: Mapped[str] = mapped_column(String(160))
    ruta: Mapped[str] = mapped_column(String(200))
    creada_en: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    leida_en: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class ActividadVista(Base):
    __tablename__ = "actividad_vistas"
    usuario_id: Mapped[int] = mapped_column(ForeignKey("usuarios.id", ondelete="CASCADE"), primary_key=True)
    huella: Mapped[str] = mapped_column(String(64), primary_key=True)
    vista_en: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
