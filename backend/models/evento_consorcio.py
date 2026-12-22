from datetime import date
from sqlalchemy import ForeignKey, String, Date
from sqlalchemy.orm import Mapped, mapped_column
from database import Base

class EventoConsorcio(Base):
    __tablename__ = "eventos_consorcio"
    id: Mapped[int] = mapped_column(primary_key=True)
    consorcio_id: Mapped[int] = mapped_column(ForeignKey("consorcios.id"), index=True)
    titulo: Mapped[str] = mapped_column(String(150))
    categoria: Mapped[str] = mapped_column(String(30))
    fecha: Mapped[date] = mapped_column(Date)
    descripcion: Mapped[str] = mapped_column(String(2000))
