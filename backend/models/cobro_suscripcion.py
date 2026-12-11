
from datetime import datetime
from decimal import Decimal

from sqlalchemy import (
    CheckConstraint,
    DateTime,
    ForeignKey,
    Numeric,
    String,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column

from database import Base


class CobroSuscripcion(Base):
    __tablename__ = "cobros_suscripciones"

    __table_args__ = (
        CheckConstraint(
            "monto > 0",
            name="ck_cobros_suscripciones_monto_positivo",
        ),
    )

    id: Mapped[int] = mapped_column(
        primary_key=True,
    )

    suscripcion_id: Mapped[int] = mapped_column(
        ForeignKey("suscripciones.id"),
        nullable=False,
        index=True,
    )

    mercado_pago_cobro_id: Mapped[str] = mapped_column(
        String(150),
        unique=True,
        nullable=False,
    )

    mercado_pago_pago_id: Mapped[str] = mapped_column(
        String(150),
        unique=True,
        nullable=False,
    )

    monto: Mapped[Decimal] = mapped_column(
        Numeric(12, 2),
        nullable=False,
    )

    moneda: Mapped[str] = mapped_column(
        String(3),
        nullable=False,
        default="ARS",
    )

    fecha_aprobacion: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
    )

    fecha_creacion: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
    )
