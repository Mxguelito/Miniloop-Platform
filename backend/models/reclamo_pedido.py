from datetime import datetime
from sqlalchemy import CheckConstraint, DateTime, ForeignKey, Index, String, Text, func, text
from sqlalchemy.orm import Mapped, mapped_column
from database import Base


class ReclamoPedido(Base):
    """Private support conversation; never changes order or delivery state."""
    __tablename__ = "reclamos_pedido"
    __table_args__ = (
        CheckConstraint("estado IN ('ABIERTA','EN_REVISION','RESUELTA')", name="chk_reclamo_estado"),
        CheckConstraint("rol_reportante IN ('CLIENTE','COMERCIO')", name="chk_reclamo_rol"),
        Index("ix_reclamos_estado_id", "estado", "id"),
        Index("ix_reclamos_pedido_reportante", "pedido_id", "reportante_id"),
        Index("uq_reclamo_activo_reportante", "pedido_id", "reportante_id", "rol_reportante", unique=True,
              postgresql_where=text("estado <> 'RESUELTA'"), sqlite_where=text("estado <> 'RESUELTA'")),
    )
    id: Mapped[int] = mapped_column(primary_key=True)
    pedido_id: Mapped[int] = mapped_column(ForeignKey("pedidos.id"))
    reportante_id: Mapped[int] = mapped_column(ForeignKey("usuarios.id"))
    rol_reportante: Mapped[str] = mapped_column(String(10))
    motivo: Mapped[str] = mapped_column(String(40))
    descripcion: Mapped[str] = mapped_column(Text)
    estado: Mapped[str] = mapped_column(String(15), server_default="ABIERTA")
    creado_en: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    revisado_en: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    revisado_por_id: Mapped[int | None] = mapped_column(ForeignKey("usuarios.id"))
    resuelto_en: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    resuelto_por_id: Mapped[int | None] = mapped_column(ForeignKey("usuarios.id"))
    respuesta: Mapped[str | None] = mapped_column(Text)
