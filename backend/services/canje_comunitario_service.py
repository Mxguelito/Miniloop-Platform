from secrets import token_urlsafe

from fastapi import HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from models.canje_comunitario import CanjeComunitario
from models.comercio import Comercio
from models.pedido import Pedido
from models.promocion_comunitaria import PromocionComunitaria
from models.zona import Zona
from models.zona_comercial_consorcio import ZonaComercialConsorcio
from schemas.promocion_comunitaria import CanjeClienteResponse, CanjeComercioResponse
from services.comercio_comunitario_service import ComercioComunitarioService
from services.promocion_comunitaria_service import PromocionComunitariaService
from services.venta_presencial_service import ahora, fecha_local


class CanjeComunitarioService:
    def __init__(self, db: Session):
        self.db = db

    def _vigente(self, comercio: Comercio):
        promo = self.db.get(PromocionComunitaria, comercio.id)
        zona = self.db.get(Zona, comercio.zona_id) if comercio.zona_id else None
        hoy = fecha_local(ahora())
        if (comercio.estado != "ACTIVO" or zona is None or zona.estado != "ACTIVA"
                or promo is None or not promo.publicada or promo.minimo_pedidos == 0
                or not promo.desde <= hoy <= promo.hasta):
            raise HTTPException(409, "El beneficio de fidelidad no está disponible")
        return promo

    def solicitar(self, consorcio_id: int, comercio_id: int, usuario_id: int, version: int):
        try:
            ComercioComunitarioService(self.db)._acceso(consorcio_id, usuario_id)
            comercio = self.db.scalar(select(Comercio).where(Comercio.id == comercio_id)
                                       .with_for_update().execution_options(populate_existing=True))
            zona_consorcio = self.db.get(ZonaComercialConsorcio, consorcio_id)
            if comercio is None or zona_consorcio is None or comercio.zona_id != zona_consorcio.zona_id:
                raise HTTPException(403, "El comercio no pertenece a tu zona comunitaria")
            promo = self._vigente(comercio)
            if promo.version != version:
                raise HTTPException(409, "La promoción cambió; actualizá el directorio")
            cantidad = self.db.scalar(select(func.count(Pedido.id)).where(
                Pedido.usuario_id == usuario_id, Pedido.comercio_id == comercio_id, Pedido.estado == "ENTREGADO"))
            if cantidad < promo.minimo_pedidos:
                raise HTTPException(403, "Todavía no alcanzaste los pedidos entregados requeridos")
            canje = self.db.scalar(select(CanjeComunitario).where(
                CanjeComunitario.comercio_id == comercio_id, CanjeComunitario.version == version,
                CanjeComunitario.usuario_id == usuario_id))
            if canje is None:
                canje = CanjeComunitario(comercio_id=comercio_id, version=version, usuario_id=usuario_id,
                                         codigo=token_urlsafe(16), creado_en=ahora())
                self.db.add(canje)
            self.db.commit()
            self.db.refresh(canje)
            return CanjeClienteResponse(codigo=canje.codigo, canjeado=canje.canjeado_en is not None)
        except Exception:
            self.db.rollback()
            raise

    def validar(self, comercio_id: int, usuario_id: int, codigo: str, confirmar: bool):
        try:
            comercio = PromocionComunitariaService(self.db)._comercio(comercio_id, usuario_id, bloquear=True)
            promo = self._vigente(comercio)
            canje = self.db.scalar(select(CanjeComunitario).where(
                CanjeComunitario.comercio_id == comercio_id, CanjeComunitario.version == promo.version,
                CanjeComunitario.codigo == codigo))
            if canje is None:
                raise HTTPException(404, "Código inválido para la promoción vigente")
            if confirmar:
                if canje.canjeado_en is not None:
                    raise HTTPException(409, "Este beneficio ya fue canjeado")
                canje.canjeado_en = ahora()
            resultado = CanjeComercioResponse(titulo=promo.titulo, canjeado=canje.canjeado_en is not None)
            self.db.commit()
            return resultado
        except Exception:
            self.db.rollback()
            raise
