from hashlib import sha256

from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from models.comercio import Comercio
from models.zona import Zona
from repositories.comercio_repository import ComercioRepository
from services.foto_producto_service import optimizar_foto
from services.auditoria_admin_service import registrar_accion_admin


class FotoComercioService:
    def __init__(self, db: Session):
        self.db = db

    def cambiar(self, comercio_id: int, usuario_id: int, data: bytes | None):
        if not ComercioRepository(self.db).es_propietario(comercio_id, usuario_id):
            raise HTTPException(403, "No podés modificar la foto de este comercio")
        foto = optimizar_foto(data) if data is not None else None
        try:
            comercio = self.db.scalar(select(Comercio).where(Comercio.id == comercio_id)
                .with_for_update().execution_options(populate_existing=True))
            if comercio is None:
                raise HTTPException(404, "Comercio no encontrado")
            if foto is not None and comercio.estado != "ACTIVO":
                raise HTTPException(409, "El comercio debe estar activo")
            version = sha256(foto).hexdigest() if foto is not None else None
            if comercio.foto_perfil_version != version:
                registrar_accion_admin(self.db, usuario_id,
                    "COMERCIO_FOTO_MODIFICADA" if foto is not None else "COMERCIO_FOTO_ELIMINADA", comercio_id)
            comercio.foto_perfil = foto
            comercio.foto_perfil_version = version
            self.db.commit()
            self.db.refresh(comercio)
            return comercio
        except Exception:
            self.db.rollback()
            raise

    def obtener(self, comercio_id: int):
        fila = self.db.execute(select(Comercio.foto_perfil, Comercio.foto_perfil_version)
            .join(Zona, Zona.id == Comercio.zona_id)
            .where(Comercio.id == comercio_id, Comercio.estado == "ACTIVO", Zona.estado == "ACTIVA",
                   Comercio.foto_perfil.is_not(None), Comercio.foto_perfil_version.is_not(None))).first()
        if fila is None:
            raise HTTPException(404, "Foto no disponible")
        return fila
