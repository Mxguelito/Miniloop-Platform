from datetime import datetime
from sqlalchemy import ForeignKey, String, LargeBinary, DateTime, func
from sqlalchemy.orm import Mapped, mapped_column
from database import Base


class DocumentoConsorcio(Base):
    __tablename__ = "documentos_consorcio"
    id: Mapped[int] = mapped_column(primary_key=True)
    consorcio_id: Mapped[int] = mapped_column(ForeignKey("consorcios.id"), index=True)
    autor_id: Mapped[int] = mapped_column(ForeignKey("usuarios.id"))
    titulo: Mapped[str] = mapped_column(String(150))
    categoria: Mapped[str] = mapped_column(String(30))
    archivo: Mapped[bytes] = mapped_column(LargeBinary, deferred=True)
    creado_en: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class EventoDocumentoConsorcio(Base):
    """Operational evidence independent of the document and user records."""
    __tablename__ = "eventos_documento_consorcio"
    id: Mapped[int] = mapped_column(primary_key=True)
    consorcio_id: Mapped[int] = mapped_column(index=True)
    documento_id: Mapped[int]
    actor_id: Mapped[int]
    accion: Mapped[str] = mapped_column(String(20))
    creado_en: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
