from fastapi import HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from models.promocion_comunitaria import PromocionComunitaria
from services.venta_presencial_service import ahora, fecha_local
from models.comercio import Comercio
from models.pedido import Pedido
from schemas.promocion_comunitaria import PromocionVisible
from models.consorcio import Consorcio
from models.usuario_consorcio import UsuarioConsorcio
from models.zona import Zona
from models.zona_comercial_consorcio import ZonaComercialConsorcio
from schemas.comercio_comunitario import ComercioComunitarioResponse
from services.suscripcion_service import SuscripcionService
from services.auditoria_admin_service import registrar_accion_consorcio


class ComercioComunitarioService:
    """Descubrimiento voluntario por zona comercial, sin divulgar datos de vecinos."""

    def __init__(self, db: Session):
        self.db = db

    def _acceso(self, consorcio_id: int, usuario_id: int):
        relacion = self.db.scalar(select(UsuarioConsorcio).where(
            UsuarioConsorcio.consorcio_id == consorcio_id,
            UsuarioConsorcio.usuario_id == usuario_id,
        ))
        if relacion is None:
            raise HTTPException(403, "No pertenecés a este consorcio")
        consorcio = self.db.get(Consorcio, consorcio_id)
        if consorcio is None or consorcio.estado != "ACTIVO":
            raise HTTPException(404, "Consorcio no disponible")
        SuscripcionService(self.db).validar_acceso(consorcio_id)
        return relacion.rol == "ADMINISTRADOR"

    def listar(self, consorcio_id: int, usuario_id: int):
        admin = self._acceso(consorcio_id, usuario_id)
        # Una consulta identifica la zona actualmente elegida y su estado.
        zona = self.db.scalar(select(Zona).join(ZonaComercialConsorcio,
            ZonaComercialConsorcio.zona_id == Zona.id).where(
            ZonaComercialConsorcio.consorcio_id == consorcio_id))
        zonas = self.db.scalars(select(Zona).where(Zona.estado == "ACTIVA")
                                .order_by(Zona.nombre, Zona.id)).all() if admin else []
        comercios = []
        promociones = []
        if zona is not None and zona.estado == "ACTIVA":
            comercios = self.db.scalars(select(Comercio).join(Zona, Zona.id == Comercio.zona_id)
                .where(Comercio.zona_id == zona.id, Zona.estado == "ACTIVA",
                       Comercio.estado == "ACTIVO")
                .order_by((Comercio.disponibilidad_pedidos == "RECIBIENDO_PEDIDOS").desc(),
                          Comercio.nombre, Comercio.id)).all()
            hoy = fecha_local(ahora())
            promociones = self.db.scalars(select(PromocionComunitaria)
                .join(Comercio, Comercio.id == PromocionComunitaria.comercio_id)
                .join(Zona, Zona.id == Comercio.zona_id)
                .where(Comercio.zona_id == zona.id, Zona.estado == "ACTIVA",
                       Comercio.estado == "ACTIVO", PromocionComunitaria.publicada.is_(True),
                       PromocionComunitaria.desde <= hoy, PromocionComunitaria.hasta >= hoy)
                .order_by(PromocionComunitaria.hasta, Comercio.nombre, Comercio.id)).all()
        ids_fidelidad = [p.comercio_id for p in promociones if p.minimo_pedidos > 0]
        conteos = dict(self.db.execute(select(Pedido.comercio_id, func.count(Pedido.id))
            .where(Pedido.usuario_id == usuario_id, Pedido.estado == "ENTREGADO",
                   Pedido.comercio_id.in_(ids_fidelidad)).group_by(Pedido.comercio_id)).all()) if ids_fidelidad else {}
        visibles = [PromocionVisible.model_validate(p).model_copy(update={
            "pedidos_entregados_propios": conteos.get(p.comercio_id, 0) if p.minimo_pedidos > 0 else None,
        }) for p in promociones]
        return ComercioComunitarioResponse(es_administrador=admin, zona=zona,
            zonas_disponibles=zonas, comercios=comercios, promociones=visibles)

    def configurar(self, consorcio_id: int, usuario_id: int, zona_id: int | None):
        if not self._acceso(consorcio_id, usuario_id):
            raise HTTPException(403, "Solo el administrador puede configurar la zona comercial")
        try:
            # Serializa dos cambios simultáneos incluso si aún no existe configuración.
            consorcio = self.db.scalar(select(Consorcio).where(Consorcio.id == consorcio_id)
                                       .with_for_update().execution_options(populate_existing=True))
            if consorcio is None or consorcio.estado != "ACTIVO":
                raise HTTPException(404, "Consorcio no disponible")
            actual = self.db.get(ZonaComercialConsorcio, consorcio_id)
            if zona_id is None:
                if actual is not None:
                    registrar_accion_consorcio(
                        self.db, usuario_id, "CONSORCIO_ZONA_DESVINCULADA", actual.zona_id, consorcio_id
                    )
                    self.db.delete(actual)
            else:
                zona = self.db.scalar(select(Zona).where(Zona.id == zona_id, Zona.estado == "ACTIVA"))
                if zona is None:
                    raise HTTPException(422, "Elegí una zona activa")
                if actual is None:
                    self.db.add(ZonaComercialConsorcio(consorcio_id=consorcio_id, zona_id=zona_id))
                    registrar_accion_consorcio(
                        self.db, usuario_id, "CONSORCIO_ZONA_VINCULADA", zona_id, consorcio_id
                    )
                elif actual.zona_id != zona_id:
                    registrar_accion_consorcio(
                        self.db, usuario_id, "CONSORCIO_ZONA_DESVINCULADA", actual.zona_id, consorcio_id
                    )
                    actual.zona_id = zona_id
                    registrar_accion_consorcio(
                        self.db, usuario_id, "CONSORCIO_ZONA_VINCULADA", zona_id, consorcio_id
                    )
            self.db.commit()
        except Exception:
            self.db.rollback()
            raise
        return self.listar(consorcio_id, usuario_id)
