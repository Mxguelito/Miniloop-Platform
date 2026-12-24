"""Opt-in browser subscriptions and durable delivery queue."""
from datetime import datetime
from sqlalchemy import DateTime, ForeignKey, Index, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column
from database import Base


class PushSuscripcion(Base):
    __tablename__ = "push_suscripciones"
    id: Mapped[int] = mapped_column(primary_key=True)
    usuario_id: Mapped[int] = mapped_column(ForeignKey("usuarios.id", ondelete="CASCADE"), index=True)
    huella: Mapped[str] = mapped_column(String(64), unique=True)
    endpoint: Mapped[str] = mapped_column(Text)
    p256dh: Mapped[str] = mapped_column(String(100))
    auth: Mapped[str] = mapped_column(String(32))
    vence_en: Mapped[datetime] = mapped_column(DateTime(timezone=True))


class PushEnvio(Base):
    __tablename__ = "push_envios"
    __table_args__ = (Index("ix_push_envios_pendientes", "proximo_intento"),)
    notificacion_id: Mapped[int] = mapped_column(ForeignKey("notificaciones.id", ondelete="CASCADE"), primary_key=True)
    suscripcion_id: Mapped[int] = mapped_column(ForeignKey("push_suscripciones.id", ondelete="CASCADE"), primary_key=True)
    intentos: Mapped[int] = mapped_column(default=0, server_default="0")
    proximo_intento: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
