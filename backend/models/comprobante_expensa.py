from datetime import datetime

from sqlalchemy import CheckConstraint, DateTime, ForeignKey, Index, LargeBinary, String, func, text
from sqlalchemy.orm import Mapped, mapped_column

from database import Base


class ComprobanteExpensa(Base):
    __tablename__ = "comprobantes_expensas"
    __table_args__ = (
        CheckConstraint("estado IN ('EN_REVISION', 'APROBADO', 'RECHAZADO')", name="chk_comprobante_expensa_estado"),
        Index("uq_comprobante_expensa_revision", "expensa_id", unique=True,
              postgresql_where=text("estado = 'EN_REVISION'")),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    expensa_id: Mapped[int] = mapped_column(ForeignKey("expensas.id"), index=True)
    usuario_id: Mapped[int] = mapped_column(ForeignKey("usuarios.id"))
    archivo: Mapped[bytes] = mapped_column(LargeBinary, deferred=True)
    tipo_archivo: Mapped[str] = mapped_column(String(40))
    estado: Mapped[str] = mapped_column(String(20), server_default="EN_REVISION")
    creado_en: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    revisado_por: Mapped[int | None] = mapped_column(ForeignKey("usuarios.id"))
    revisado_en: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    motivo_rechazo: Mapped[str | None] = mapped_column(String(500))
