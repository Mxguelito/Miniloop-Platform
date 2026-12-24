from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, Integer, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from database import Base


class CanjeComunitario(Base):
    __tablename__ = "canjes_comunitarios"
    __table_args__ = (UniqueConstraint("comercio_id", "version", "usuario_id", name="uq_canje_cliente_version"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    comercio_id: Mapped[int] = mapped_column(ForeignKey("comercios.id"), nullable=False)
    version: Mapped[int] = mapped_column(Integer, nullable=False)
    usuario_id: Mapped[int] = mapped_column(ForeignKey("usuarios.id"), nullable=False)
    codigo: Mapped[str] = mapped_column(String(32), unique=True, nullable=False)
    creado_en: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    canjeado_en: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
