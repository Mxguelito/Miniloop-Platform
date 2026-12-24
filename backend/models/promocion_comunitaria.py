from datetime import date, datetime

from sqlalchemy import Boolean, CheckConstraint, Date, DateTime, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column

from database import Base


class PromocionComunitaria(Base):
    __tablename__ = "promociones_comunitarias"
    __table_args__ = (
        CheckConstraint("hasta >= desde", name="chk_promocion_periodo"),
    )

    comercio_id: Mapped[int] = mapped_column(ForeignKey("comercios.id"), primary_key=True)
    titulo: Mapped[str] = mapped_column(String(100), nullable=False)
    condiciones: Mapped[str] = mapped_column(String(500), nullable=False)
    desde: Mapped[date] = mapped_column(Date, nullable=False)
    hasta: Mapped[date] = mapped_column(Date, nullable=False)
    publicada: Mapped[bool] = mapped_column(Boolean, nullable=False)
    actualizado_en: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
