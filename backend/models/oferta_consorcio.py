from datetime import datetime
from sqlalchemy import CheckConstraint, DateTime, ForeignKey, Index, String, Text, func, text
from sqlalchemy.orm import Mapped, mapped_column
from database import Base


class OfertaConsorcio(Base):
    __tablename__ = "ofertas_consorcio"
    __table_args__ = (
        CheckConstraint("monto_ars > 0 AND monto_ars <= 100000000", name="ck_oferta_monto"),
        CheckConstraint("estado IN ('ENVIADA','ACEPTADA','RECHAZADA','RETIRADA')", name="ck_oferta_estado"),
        Index("uq_oferta_enviada_consorcio", "consorcio_id", unique=True,
              postgresql_where=text("estado = 'ENVIADA'"), sqlite_where=text("estado = 'ENVIADA'")),
    )
    id: Mapped[int] = mapped_column(primary_key=True)
    referencia: Mapped[str] = mapped_column(String(36), unique=True)
    consorcio_id: Mapped[int] = mapped_column(ForeignKey("consorcios.id"), index=True)
    destinatario_id: Mapped[int] = mapped_column(ForeignKey("usuarios.id"))
    emisor_id: Mapped[int] = mapped_column(ForeignKey("usuarios.id"))
    monto_ars: Mapped[int]
    texto: Mapped[str] = mapped_column(Text())
    sha256: Mapped[str] = mapped_column(String(64))
    estado: Mapped[str] = mapped_column(String(20))
    creado_en: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    vence_en: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    resuelto_en: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    resuelto_por: Mapped[int | None] = mapped_column(ForeignKey("usuarios.id"))
