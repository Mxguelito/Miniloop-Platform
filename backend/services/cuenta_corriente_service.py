from collections import defaultdict
from decimal import Decimal
from datetime import datetime
from zoneinfo import ZoneInfo

from fastapi import HTTPException
from sqlalchemy import case, func, select
from sqlalchemy.orm import Session

from models.expensa import Expensa
from models.ingreso import Ingreso
from models.recargo_expensa import RecargoExpensa
from models.unidad import Unidad
from models.usuario import Usuario
from models.usuario_consorcio import UsuarioConsorcio
from schemas.cuenta_corriente import (
    CuentaCorrienteDetalleResponse,
    CuentasCorrientesResponse,
    MovimientoExpensaResponse,
    UnidadCuentaResponse,
    RecargoResponse, PagoResponse,
)
from services.suscripcion_service import SuscripcionService


class CuentaCorrienteService:
    """Consulta capital emitido y registrado como pagado, sin modificar expensas."""

    def __init__(self, db: Session):
        self.db = db

    def _acceso(self, consorcio_id: int, usuario_id: int) -> UsuarioConsorcio:
        relacion = self.db.scalar(
            select(UsuarioConsorcio).where(
                UsuarioConsorcio.consorcio_id == consorcio_id,
                UsuarioConsorcio.usuario_id == usuario_id,
            )
        )
        if relacion is None:
            raise HTTPException(403, "No pertenecés a este consorcio")
        SuscripcionService(self.db).validar_acceso(consorcio_id)
        return relacion

    def _miembros(self, consorcio_id: int, unidad_id: int | None = None):
        consulta = (
            select(UsuarioConsorcio.unidad_id, Usuario.nombre)
            .join(Usuario, Usuario.id == UsuarioConsorcio.usuario_id)
            .join(Unidad, Unidad.id == UsuarioConsorcio.unidad_id)
            .where(
                UsuarioConsorcio.consorcio_id == consorcio_id,
                Unidad.consorcio_id == consorcio_id,
            )
            .order_by(Usuario.nombre, Usuario.id)
        )
        if unidad_id is not None:
            consulta = consulta.where(Unidad.id == unidad_id)
        miembros = defaultdict(list)
        for uid, nombre in self.db.execute(consulta):
            miembros[uid].append(nombre)
        return miembros

    def listar(self, consorcio_id: int, usuario_id: int) -> CuentasCorrientesResponse:
        relacion = self._acceso(consorcio_id, usuario_id)
        admin = relacion.rol == "ADMINISTRADOR"
        unidades = []
        hoy = datetime.now(ZoneInfo("America/Argentina/Buenos_Aires")).date()
        pagado_expr = case((Expensa.estado == "PAGADA", Expensa.monto), else_=Expensa.monto_pagado)
        saldo_expr = Expensa.monto - pagado_expr
        if admin or relacion.unidad_id is not None:
            consulta = (
                select(
                    Unidad.id,
                    Unidad.identificador,
                    func.coalesce(func.sum(Expensa.monto), 0),
                    func.coalesce(func.sum(pagado_expr), 0),
                    func.coalesce(func.sum(case((Expensa.estado == "PENDIENTE", saldo_expr), else_=0)), 0),
                    func.coalesce(func.sum(case((Expensa.estado == "PENDIENTE", 1), else_=0)), 0),
                    func.coalesce(func.sum(case(((Expensa.estado == "PENDIENTE") & (Expensa.fecha_vencimiento < hoy), saldo_expr), else_=0)), 0),
                )
                .outerjoin(Expensa, Expensa.unidad_id == Unidad.id)
                .where(Unidad.consorcio_id == consorcio_id)
                .group_by(Unidad.id, Unidad.identificador)
            )
            if not admin:
                consulta = consulta.where(Unidad.id == relacion.unidad_id)
            miembros = self._miembros(consorcio_id) if admin else {}
            recargos_q = select(Expensa.unidad_id, func.sum(RecargoExpensa.monto - RecargoExpensa.monto_pagado)).join(
                RecargoExpensa, RecargoExpensa.expensa_id == Expensa.id
            ).join(Unidad, Unidad.id == Expensa.unidad_id).where(
                Unidad.consorcio_id == consorcio_id, RecargoExpensa.anulado_en.is_(None)
            ).group_by(Expensa.unidad_id)
            if not admin:
                recargos_q = recargos_q.where(Unidad.id == relacion.unidad_id)
            recargos = dict(self.db.execute(recargos_q).all())
            for uid, identificador, emitido, pagado, pendiente, cantidad, vencido in self.db.execute(consulta):
                unidades.append(UnidadCuentaResponse(
                    unidad_id=uid,
                    identificador=identificador,
                    miembros=miembros.get(uid, []),
                    total_emitido=emitido,
                    total_pagado=pagado,
                    saldo_pendiente=pendiente,
                    expensas_pendientes=cantidad,
                    capital_vencido=vencido,
                    recargos_pendientes=recargos.get(uid, Decimal("0")),
                    saldo_total=pendiente + recargos.get(uid, Decimal("0")),
                ))
            unidades.sort(key=lambda u: (-u.saldo_total, u.identificador.casefold(), u.unidad_id))
        return CuentasCorrientesResponse(
            es_administrador=admin,
            unidades=unidades,
            total_pendiente=sum((u.saldo_pendiente for u in unidades), Decimal("0")),
            total_pagado=sum((u.total_pagado for u in unidades), Decimal("0")),
            unidades_con_deuda=sum(u.saldo_total > 0 for u in unidades),
            total_vencido=sum((u.capital_vencido for u in unidades), Decimal("0")),
            total_recargos=sum((u.recargos_pendientes for u in unidades), Decimal("0")),
            saldo_total=sum((u.saldo_total for u in unidades), Decimal("0")),
        )

    def detalle(self, consorcio_id: int, unidad_id: int, usuario_id: int) -> CuentaCorrienteDetalleResponse:
        relacion = self._acceso(consorcio_id, usuario_id)
        admin = relacion.rol == "ADMINISTRADOR"
        if not admin and relacion.unidad_id != unidad_id:
            raise HTTPException(403, "No tenés acceso a esta cuenta corriente")
        unidad = self.db.scalar(select(Unidad).where(
            Unidad.id == unidad_id, Unidad.consorcio_id == consorcio_id
        ))
        if unidad is None:
            raise HTTPException(404, "Unidad no encontrada")
        expensas = self.db.scalars(
            select(Expensa).where(Expensa.unidad_id == unidad.id)
            .order_by(Expensa.anio.desc().nulls_last(), Expensa.mes.desc().nulls_last(), Expensa.id.desc())
        ).all()
        pendientes = [e for e in expensas if e.estado == "PENDIENTE"]
        hoy = datetime.now(ZoneInfo("America/Argentina/Buenos_Aires")).date()
        recargos = self.db.scalars(select(RecargoExpensa).where(RecargoExpensa.expensa_id.in_([e.id for e in expensas])).order_by(RecargoExpensa.fecha.desc(), RecargoExpensa.id.desc())).all()
        pagos = self.db.scalars(select(Ingreso).where(Ingreso.consorcio_id == consorcio_id, (Ingreso.expensa_id.in_([e.id for e in expensas])) | (Ingreso.recargo_id.in_([r.id for r in recargos]))).order_by(Ingreso.fecha.desc(), Ingreso.id.desc())).all()
        saldo = sum((e.capital_pendiente for e in pendientes), Decimal("0"))
        recargos_pendientes = sum((r.monto - r.monto_pagado for r in recargos if r.anulado_en is None), Decimal("0"))
        return CuentaCorrienteDetalleResponse(
            unidad_id=unidad.id,
            identificador=unidad.identificador,
            miembros=self._miembros(consorcio_id, unidad_id).get(unidad_id, []) if admin else [],
            total_emitido=sum((e.monto for e in expensas), Decimal("0")),
            total_pagado=sum((e.capital_pagado for e in expensas), Decimal("0")),
            saldo_pendiente=saldo,
            capital_vencido=sum((e.capital_pendiente for e in pendientes if e.fecha_vencimiento and e.fecha_vencimiento < hoy), Decimal("0")),
            recargos_pendientes=recargos_pendientes, saldo_total=saldo + recargos_pendientes,
            recargos=[RecargoResponse.model_validate(r) for r in recargos],
            pagos=[PagoResponse.model_validate(p) for p in pagos],
            expensas_pendientes=len(pendientes),
            expensas=[MovimientoExpensaResponse.model_validate(e) for e in expensas],
        )
