from datetime import datetime
from decimal import Decimal
from sqlalchemy import CheckConstraint, DateTime, ForeignKey, Index, Numeric, String, Text, func, false
from sqlalchemy.orm import Mapped, mapped_column
from database import Base


class ProyectoComunidad(Base):
    __tablename__ = "proyectos_comunidad"
    __table_args__ = (
        CheckConstraint("etapa BETWEEN 0 AND 4", name="chk_proyecto_etapa"),
        CheckConstraint("presupuesto IS NULL OR presupuesto > 0", name="chk_proyecto_presupuesto"),
        Index("ix_proyectos_comunidad_consorcio_id_id", "consorcio_id", "id"),
    )
    id: Mapped[int] = mapped_column(primary_key=True)
    consorcio_id: Mapped[int] = mapped_column(ForeignKey("consorcios.id"))
    titulo: Mapped[str] = mapped_column(String(120))
    descripcion: Mapped[str] = mapped_column(Text)
    presupuesto: Mapped[Decimal | None] = mapped_column(Numeric(12, 2))
    etapa: Mapped[int] = mapped_column(default=0, server_default="0")
    cancelado: Mapped[bool] = mapped_column(default=False, server_default=false())
    version: Mapped[int] = mapped_column(default=1, server_default="1")
    creado_en: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class GastoProyectoComunidad(Base):
    __tablename__ = "gastos_proyectos_comunidad"
    # Un gasto registrado puede estar vinculado a un único proyecto.
    gasto_id: Mapped[int] = mapped_column(ForeignKey("gastos.id"), primary_key=True)
    proyecto_id: Mapped[int] = mapped_column(ForeignKey("proyectos_comunidad.id"), index=True)


class EventoProyectoComunidad(Base):
    __tablename__ = "eventos_proyectos_comunidad"
    __table_args__ = (Index("ix_eventos_proyectos_proyecto_id_id", "proyecto_id", "id"),)
    id: Mapped[int] = mapped_column(primary_key=True)
    proyecto_id: Mapped[int] = mapped_column(ForeignKey("proyectos_comunidad.id"))
    actor_id: Mapped[int]
    accion: Mapped[str] = mapped_column(String(24))
    etapa: Mapped[int]
    nota: Mapped[str] = mapped_column(Text)
    gasto_id: Mapped[int | None]
    creado_en: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
