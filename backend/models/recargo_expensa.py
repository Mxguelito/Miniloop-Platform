from datetime import date
from decimal import Decimal
from sqlalchemy import CheckConstraint, Date, ForeignKey, Numeric, String, Index, text
from sqlalchemy.orm import Mapped, mapped_column

from database import Base


class RecargoExpensa(Base):
    __tablename__ = "recargos_expensas"
    __table_args__ = (
        Index("uq_recargo_expensa_tipo_periodo", "expensa_id", "tipo", "periodo", unique=True,
              postgresql_where=text("anulado_en IS NULL"), sqlite_where=text("anulado_en IS NULL")),
        CheckConstraint("tipo IN ('INTERES', 'MULTA')", name="chk_recargo_tipo"),
        CheckConstraint("monto > 0 AND base > 0 AND porcentaje > 0", name="chk_recargo_importes"),
        CheckConstraint("monto_pagado >= 0 AND monto_pagado <= monto", name="chk_recargo_pagado"),
    )
    id: Mapped[int] = mapped_column(primary_key=True)
    expensa_id: Mapped[int] = mapped_column(ForeignKey("expensas.id"), index=True)
    tipo: Mapped[str] = mapped_column(String(20))
    periodo: Mapped[str] = mapped_column(String(7))
    base: Mapped[Decimal] = mapped_column(Numeric(12, 2))
    porcentaje: Mapped[Decimal] = mapped_column(Numeric(7, 2))
    monto: Mapped[Decimal] = mapped_column(Numeric(12, 2))
    monto_pagado: Mapped[Decimal] = mapped_column(Numeric(12, 2), default=0, server_default="0")
    motivo: Mapped[str] = mapped_column(String(500))
    fecha: Mapped[date] = mapped_column(Date)
    creado_por: Mapped[int] = mapped_column(ForeignKey("usuarios.id"))
    anulado_en: Mapped[date | None] = mapped_column(Date)
    anulado_por: Mapped[int | None] = mapped_column(ForeignKey("usuarios.id"))
    motivo_anulacion: Mapped[str | None] = mapped_column(String(500))
