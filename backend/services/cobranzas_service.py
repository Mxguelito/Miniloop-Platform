from services.auditoria_admin_service import registrar_accion_consorcio
from datetime import datetime
from hashlib import sha256
import json
from decimal import Decimal, ROUND_HALF_UP
from zoneinfo import ZoneInfo

from fastapi import HTTPException
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError

from models.comprobante_expensa import ComprobanteExpensa
from models.expensa import Expensa
from models.ingreso import Ingreso
from models.recargo_expensa import RecargoExpensa
from models.unidad import Unidad
from repositories.ingreso_repository import IngresoRepository
from services.cuenta_corriente_service import CuentaCorrienteService


def hoy_local():
    return datetime.now(ZoneInfo("America/Argentina/Buenos_Aires")).date()


class CobranzasService(CuentaCorrienteService):
    def _admin(self, consorcio_id, usuario_id):
        if self._acceso(consorcio_id, usuario_id).rol != "ADMINISTRADOR":
            raise HTTPException(403, "Solo el administrador puede gestionar cobranzas")

    def _expensas(self, consorcio_id):
        return select(Expensa).join(Unidad, Unidad.id == Expensa.unidad_id).where(
            Unidad.consorcio_id == consorcio_id
        )

    def periodos_sin_vencimiento(self, consorcio_id, usuario_id):
        """Only pending fees missing a date; never expose individual residents."""
        self._admin(consorcio_id, usuario_id)
        filas = self.db.execute(
            select(Expensa.anio, Expensa.mes, func.count(Expensa.id))
            .select_from(Expensa).join(Unidad, Unidad.id == Expensa.unidad_id)
            .where(Unidad.consorcio_id == consorcio_id, Expensa.estado == "PENDIENTE",
                   Expensa.fecha_vencimiento.is_(None))
            .group_by(Expensa.anio, Expensa.mes)
            .order_by(Expensa.anio.desc(), Expensa.mes.desc())
        ).all()
        periodos, sin_periodo = [], 0
        for anio, mes, cantidad in filas:
            if anio is None or mes is None or not 2000 <= anio <= 2100 or not 1 <= mes <= 12:
                sin_periodo += cantidad
            else:
                periodos.append({"anio": anio, "mes": mes, "cantidad": cantidad})
        return {"periodos": periodos, "sin_periodo": sin_periodo}

    def vencimiento(self, consorcio_id, usuario_id, data):
        self._admin(consorcio_id, usuario_id)
        if (data.fecha.year, data.fecha.month) < (data.anio, data.mes):
            raise HTTPException(422, "El vencimiento no puede ser anterior al período")
        try:
            filas = self.db.scalars(self._expensas(consorcio_id).where(
                Expensa.mes == data.mes, Expensa.anio == data.anio,
                Expensa.estado == "PENDIENTE", Expensa.fecha_vencimiento.is_(None),
            ).order_by(Expensa.id).with_for_update(of=Expensa)).all()
            for e in filas:
                e.fecha_vencimiento = data.fecha
                registrar_accion_consorcio(self.db, usuario_id, "VENCIMIENTO_ASIGNADO", e.id, consorcio_id)
            self.db.commit()
            return {"actualizadas": len(filas)}
        except Exception:
            self.db.rollback()
            raise

    def recargos(self, consorcio_id, usuario_id, data, confirmar=False):
        self._admin(consorcio_id, usuario_id)
        hoy = hoy_local()
        periodo = hoy.strftime("%Y-%m")
        unidades = set(data.unidades)
        validas = set(self.db.scalars(select(Unidad.id).where(
            Unidad.consorcio_id == consorcio_id, Unidad.id.in_(unidades)
        )).all())
        if validas != unidades:
            raise HTTPException(404, "Hay unidades que no pertenecen al consorcio")
        try:
            query = self._expensas(consorcio_id).where(
                Expensa.unidad_id.in_(unidades), Expensa.estado == "PENDIENTE",
                Expensa.fecha_vencimiento < hoy,
            ).order_by(Expensa.id)
            if confirmar:
                query = query.with_for_update(of=Expensa)
            filas = self.db.scalars(query).all()
            existentes = set(self.db.scalars(select(RecargoExpensa.expensa_id).where(
                RecargoExpensa.expensa_id.in_([e.id for e in filas]),
                RecargoExpensa.tipo == data.tipo, RecargoExpensa.periodo == periodo, RecargoExpensa.anulado_en.is_(None),
            )).all())
            calculados = []
            for e in filas:
                if e.id in existentes or e.capital_pendiente <= 0:
                    continue
                base = e.capital_pendiente
                importe = (base * data.porcentaje / Decimal("100")).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
                if importe > 0:
                    calculados.append((e, base, importe))
            total = sum((x[2] for x in calculados), Decimal("0.00"))
            # La suma sola no identifica qué expensas se van a afectar.
            # Incluimos el período, los datos de la operación y cada saldo exacto.
            huella = sha256(json.dumps({
                "consorcio": consorcio_id, "usuario": usuario_id,
                "periodo": periodo, "tipo": data.tipo,
                "porcentaje": format(data.porcentaje.normalize(), "f"),
                "motivo": data.motivo, "unidades": sorted(unidades),
                "expensas": [[e.id, e.unidad_id, e.fecha_vencimiento.isoformat(),
                              format(base, ".2f"), format(importe, ".2f")]
                             for e, base, importe in calculados],
            }, sort_keys=True, separators=(",", ":")).encode()).hexdigest()
            if confirmar:
                if not calculados or data.total_confirmado != total or data.huella_previa != huella:
                    raise HTTPException(409, "El saldo o los recargos cambiaron. Revisá la vista previa nuevamente.")
                for e, base, importe in calculados:
                    recargo = RecargoExpensa(expensa_id=e.id, tipo=data.tipo, periodo=periodo,
                        base=base, porcentaje=data.porcentaje, monto=importe, motivo=data.motivo,
                        fecha=hoy, creado_por=usuario_id)
                    self.db.add(recargo)
                    self.db.flush()
                    registrar_accion_consorcio(self.db, usuario_id, "RECARGO_APLICADO", recargo.id, consorcio_id)
                self.db.commit()
            return {"total": str(total), "cantidad": len(calculados), "periodo": periodo,
                    "omitidas_por_recargo": len(existentes), "huella_previa": huella,
                    "detalle": [{"expensa_id": e.id, "unidad_id": e.unidad_id,
                                 "base": str(base), "monto": str(importe), "mes": e.mes, "anio": e.anio} for e, base, importe in calculados]}
        except IntegrityError as e:
            self.db.rollback()
            raise HTTPException(409, "El recargo ya existe para ese período") from e
        except Exception:
            self.db.rollback()
            raise

    def _expensa_bloqueada(self, consorcio_id, expensa_id):
        e = self.db.scalar(self._expensas(consorcio_id).where(Expensa.id == expensa_id).with_for_update(of=Expensa))
        if e is None:
            raise HTTPException(404, "Expensa no encontrada")
        return e

    def _recargo_bloqueado(self, consorcio_id, recargo_id):
        r = self.db.scalar(select(RecargoExpensa).join(Expensa, Expensa.id == RecargoExpensa.expensa_id)
            .join(Unidad, Unidad.id == Expensa.unidad_id).where(
                RecargoExpensa.id == recargo_id, Unidad.consorcio_id == consorcio_id
            ).with_for_update(of=RecargoExpensa))
        if r is None:
            raise HTTPException(404, "Recargo no encontrado")
        return r

    def pagar(self, consorcio_id, usuario_id, objeto_id, data, es_recargo=False):
        self._admin(consorcio_id, usuario_id)
        operacion = str(data.operacion_id)
        try:
            objeto = self._recargo_bloqueado(consorcio_id, objeto_id) if es_recargo else self._expensa_bloqueada(consorcio_id, objeto_id)
            previo = self.db.scalar(select(Ingreso).where(Ingreso.operacion_id == operacion))
            if previo:
                coincide = (previo.recargo_id == objeto_id if es_recargo else previo.expensa_id == objeto_id)
                if previo.consorcio_id != consorcio_id or not coincide or previo.monto != data.importe:
                    raise HTTPException(409, "Identificador de operación ya utilizado")
                return {"ingreso_id": previo.id}
            if es_recargo:
                if objeto.anulado_en:
                    raise HTTPException(409, "El recargo está anulado")
                saldo = objeto.monto - objeto.monto_pagado
                expensa = self.db.get(Expensa, objeto.expensa_id)
            else:
                if objeto.estado != "PENDIENTE":
                    raise HTTPException(409, "La expensa ya no está pendiente")
                saldo = objeto.capital_pendiente
                expensa = objeto
                evidencia = self.db.scalar(select(ComprobanteExpensa.id).where(
                    ComprobanteExpensa.expensa_id == objeto.id, ComprobanteExpensa.estado == "EN_REVISION"
                ))
                if evidencia is not None:
                    raise HTTPException(409, "Revisá el comprobante pendiente desde Expensas")
            if data.importe > saldo:
                raise HTTPException(422, "El importe supera el saldo pendiente")
            objeto.monto_pagado = (objeto.monto_pagado or Decimal("0")) + data.importe
            hoy = hoy_local()
            if not es_recargo and data.importe == saldo:
                objeto.estado = "PAGADA"
                objeto.fecha_pago = hoy
            unidad = self.db.get(Unidad, expensa.unidad_id)
            ingreso = IngresoRepository(self.db).crear(
                consorcio_id=consorcio_id, concepto=f"Cobro {'recargo' if es_recargo else 'expensa'} - Unidad {unidad.identificador} - {expensa.mes}/{expensa.anio}",
                monto=data.importe, fecha=hoy, commit=False,
                tipo="RECARGO" if es_recargo else "EXPENSA",
                expensa_id=None if es_recargo else objeto.id,
                recargo_id=objeto.id if es_recargo else None,
                operacion_id=operacion, registrado_por=usuario_id,
            )
            ingreso_id = ingreso.id
            registrar_accion_consorcio(self.db, usuario_id, "COBRO_RECARGO_REGISTRADO" if es_recargo else "COBRO_CAPITAL_REGISTRADO", ingreso_id, consorcio_id)
            self.db.commit()
            return {"ingreso_id": ingreso_id}
        except IntegrityError as e:
            self.db.rollback()
            raise HTTPException(409, "Operación ya registrada; actualizá la cuenta") from e
        except Exception:
            self.db.rollback()
            raise

    def anular(self, consorcio_id, usuario_id, recargo_id, data):
        self._admin(consorcio_id, usuario_id)
        try:
            r = self._recargo_bloqueado(consorcio_id, recargo_id)
            if r.anulado_en or r.monto_pagado > 0:
                raise HTTPException(409, "Solo se pueden anular recargos sin cobros registrados")
            r.anulado_en, r.anulado_por, r.motivo_anulacion = hoy_local(), usuario_id, data.motivo
            registrar_accion_consorcio(self.db, usuario_id, "RECARGO_ANULADO", r.id, consorcio_id)
            self.db.commit()
            return {"anulado": True}
        except Exception:
            self.db.rollback()
            raise

