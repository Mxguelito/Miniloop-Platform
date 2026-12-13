
from datetime import datetime
from decimal import Decimal

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    Numeric,
    String,
    func,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column

from database import Base


class Suscripcion(Base):
    __tablename__ = "suscripciones"

    __table_args__ = (
        CheckConstraint(
            "estado IN ('PENDIENTE', 'ACTIVA', "
            "'VENCIDA', 'CANCELADA')",
            name="ck_suscripciones_estado",
        ),
        CheckConstraint(
            "precio_contratado > 0",
            name="ck_suscripciones_precio_positivo",
        ),
        CheckConstraint(
            "fecha_vencimiento IS NULL OR "
            "(fecha_inicio IS NOT NULL AND "
            "fecha_vencimiento > fecha_inicio)",
            name="ck_suscripciones_fechas",
        ),
        CheckConstraint(
            "estado != 'ACTIVA' OR "
            "(fecha_inicio IS NOT NULL AND "
            "fecha_vencimiento IS NOT NULL)",
            name="ck_suscripciones_activa_fechas",
        ),
        Index(
            "uq_suscripciones_consorcio_activa",
            "consorcio_id",
            unique=True,
            postgresql_where=text("estado = 'ACTIVA'"),
        ),
    )

    id: Mapped[int] = mapped_column(
        primary_key=True
    )

    consorcio_id: Mapped[int] = mapped_column(
        ForeignKey("consorcios.id"),
        nullable=False,
        index=True
    )

    plan_id: Mapped[int] = mapped_column(
        ForeignKey("planes.id"),
        nullable=False,
        index=True
    )

    estado: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
        default="PENDIENTE"
    )

    precio_contratado: Mapped[Decimal] = mapped_column(
        Numeric(12, 2),
        nullable=False
    )

    moneda: Mapped[str] = mapped_column(
        String(3),
        nullable=False,
        default="ARS"
    )

    fecha_creacion: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now()
    )

    fecha_inicio: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True
    )

    fecha_vencimiento: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True
    )

    referencia_externa: Mapped[str | None] = mapped_column(
        String(150),
        unique=True,
        nullable=True
    )



    mercado_pago_id: Mapped[str | None] = mapped_column(
        String(150),
        unique=True,
        nullable=True
    )


    url_checkout: Mapped[str | None] = mapped_column(
        String(2048),
        nullable=True
    )
    renovacion_automatica: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=True,
        server_default=text("true"),
    )
