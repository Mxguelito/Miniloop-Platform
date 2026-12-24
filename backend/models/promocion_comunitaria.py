from datetime import date, datetime

from sqlalchemy import Boolean, CheckConstraint, Date, DateTime, ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from database import Base


class PromocionComunitaria(Base):
    __tablename__ = "promociones_comunitarias"
    __table_args__ = (
        CheckConstraint("hasta >= desde", name="chk_promocion_periodo"),
        CheckConstraint("minimo_pedidos BETWEEN 0 AND 20", name="chk_promocion_minimo"),
    )

    comercio_id: Mapped[int] = mapped_column(ForeignKey("comercios.id"), primary_key=True)
    titulo: Mapped[str] = mapped_column(String(100), nullable=False)
    condiciones: Mapped[str] = mapped_column(String(500), nullable=False)
    desde: Mapped[date] = mapped_column(Date, nullable=False)
    hasta: Mapped[date] = mapped_column(Date, nullable=False)
    minimo_pedidos: Mapped[int] = mapped_column(Integer, nullable=False, default=0, server_default="0")
    version: Mapped[int] = mapped_column(Integer, nullable=False, default=1, server_default="1")
    publicada: Mapped[bool] = mapped_column(Boolean, nullable=False)
    actualizado_en: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
