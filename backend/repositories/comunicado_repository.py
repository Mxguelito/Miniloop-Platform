from sqlalchemy.orm import Session

from models.comunicado import Comunicado, LecturaComunicado
from sqlalchemy import select
from sqlalchemy.dialects.postgresql import insert


class ComunicadoRepository:

    def __init__(self, db: Session):

        self.db = db

    # =========================
    # CREAR COMUNICADO
    # =========================

    def crear(
        self,
        consorcio_id: int,
        autor_id: int,
        titulo: str,
        mensaje: str,
        categoria: str = 'GENERAL',
        importante: bool = False
    ) -> Comunicado:

        comunicado = Comunicado(
            consorcio_id=consorcio_id,
            autor_id=autor_id,
            titulo=titulo,
            mensaje=mensaje,
            categoria=categoria,
            importante=importante
        )

        try:

            self.db.add(comunicado)

            self.db.commit()

        except Exception:

            self.db.rollback()

            raise

        self.db.refresh(comunicado)

        return comunicado

    # =========================
    # LISTAR POR CONSORCIO
    # =========================

    def listar_por_consorcio(
        self,
        consorcio_id: int
    ) -> list[Comunicado]:

        return (
            self.db.query(Comunicado)
            .filter(
                Comunicado.consorcio_id == consorcio_id
            )
            .order_by(
                Comunicado.importante.desc(),
                Comunicado.fecha_creacion.desc()
            )
            .all()
        )

    def listar_lecturas(self, consorcio_id: int, usuario_id: int) -> list[int]:
        return list(self.db.scalars(select(LecturaComunicado.comunicado_id).join(Comunicado, Comunicado.id == LecturaComunicado.comunicado_id).where(Comunicado.consorcio_id == consorcio_id, LecturaComunicado.usuario_id == usuario_id)).all())

    def confirmar_lectura(self, consorcio_id: int, comunicado_id: int, usuario_id: int) -> bool:
        existe = self.db.scalar(select(Comunicado.id).where(Comunicado.id == comunicado_id, Comunicado.consorcio_id == consorcio_id))
        if existe is None:
            return False
        try:
            self.db.execute(insert(LecturaComunicado).values(comunicado_id=comunicado_id, usuario_id=usuario_id).on_conflict_do_nothing(index_elements=["comunicado_id", "usuario_id"]))
            self.db.commit()
        except Exception:
            self.db.rollback()
            raise
        return True

    def modificar(self, consorcio_id, comunicado_id, data=None):
        comunicado = self.db.scalar(select(Comunicado).where(Comunicado.id == comunicado_id, Comunicado.consorcio_id == consorcio_id).with_for_update())
        if comunicado is None:
            return None
        try:
            if data is None:
                self.db.delete(comunicado)
            else:
                for campo in ("titulo", "mensaje", "categoria", "importante"):
                    setattr(comunicado, campo, getattr(data, campo))
            self.db.commit()
        except Exception:
            self.db.rollback()
            raise
        if data is not None:
            self.db.refresh(comunicado)
        return comunicado
