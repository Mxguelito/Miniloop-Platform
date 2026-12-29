"""Anonymous, bounded-cardinality security telemetry per UTC hour."""
from datetime import datetime
from sqlalchemy import BigInteger, CheckConstraint, DateTime, String
from sqlalchemy.orm import Mapped, mapped_column
from database import Base

CATEGORIAS = ("LOGIN_401", "LOGIN_403", "LOGIN_429", "API_401", "API_403", "API_429")


class SenalSeguridad(Base):
    __tablename__ = "senal_seguridad"
    __table_args__ = (
        CheckConstraint("cantidad > 0", name="ck_senal_seguridad_cantidad"),
        CheckConstraint("categoria IN ('LOGIN_401','LOGIN_403','LOGIN_429','API_401','API_403','API_429')", name="ck_senal_seguridad_categoria"),
    )
    hora: Mapped[datetime] = mapped_column(DateTime(timezone=True), primary_key=True)
    categoria: Mapped[str] = mapped_column(String(12), primary_key=True)
    cantidad: Mapped[int] = mapped_column(BigInteger, nullable=False)
