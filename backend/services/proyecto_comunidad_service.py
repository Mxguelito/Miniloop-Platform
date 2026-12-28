from decimal import Decimal
from fastapi import HTTPException
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from models.gasto import Gasto
from models.usuario import Usuario
from services.auditoria_admin_service import registrar_accion_consorcio
from models.proyecto_comunidad import ProyectoComunidad as P, GastoProyectoComunidad as V, EventoProyectoComunidad as E
from repositories.consorcio_repository import ConsorcioRepository
from services.suscripcion_service import SuscripcionService


class ProyectoComunidadService:
    def __init__(self, db):
        self.db = db
        self.consorcios = ConsorcioRepository(db)

    def acceso(self, cid, usuario, escritura=False):
        if not self.consorcios.es_miembro(cid, usuario.id):
            raise HTTPException(403, "No pertenecés a este consorcio")
        SuscripcionService(self.db).validar_acceso(cid)
        admin = self.consorcios.es_administrador(cid, usuario.id)
        if escritura and not admin:
            raise HTTPException(403, "Solo la administración puede gestionar proyectos")
        return admin

    def proyecto(self, cid, pid, lock=False):
        q = select(P).where(P.consorcio_id == cid, P.id == pid)
        if lock:
            q = q.with_for_update()
        proyecto = self.db.scalar(q)
        if proyecto is None:
            raise HTTPException(404, "Proyecto no encontrado")
        return proyecto

    def resumenes(self, cid, proyectos):
        if not proyectos:
            return []
        totales = {pid: (monto, cantidad) for pid, monto, cantidad in self.db.execute(
            select(V.proyecto_id, func.sum(Gasto.monto), func.count(Gasto.id))
            .join(Gasto, Gasto.id == V.gasto_id)
            .where(V.proyecto_id.in_([p.id for p in proyectos]), Gasto.consorcio_id == cid)
            .group_by(V.proyecto_id)
        )}
        return [dict(id=p.id, titulo=p.titulo, descripcion=p.descripcion, presupuesto=p.presupuesto,
                     etapa=p.etapa, cancelado=p.cancelado, version=p.version, creado_en=p.creado_en,
                     gastos_registrados=totales.get(p.id, (Decimal("0.00"), 0))[0],
                     cantidad_gastos=totales.get(p.id, (Decimal("0.00"), 0))[1]) for p in proyectos]

    def listar(self, cid, usuario, limite=20, antes_de=None):
        admin = self.acceso(cid, usuario)
        q = select(P).where(P.consorcio_id == cid)
        if antes_de is not None:
            q = q.where(P.id < antes_de)
        filas = list(self.db.scalars(q.order_by(P.id.desc()).limit(limite + 1)))
        return dict(es_administrador=admin, items=self.resumenes(cid, filas[:limite]),
                    siguiente=filas[limite-1].id if len(filas) > limite else None)

    def detalle(self, cid, pid, usuario):
        self.acceso(cid, usuario)
        return self.resumenes(cid, [self.proyecto(cid, pid)])[0]

    def evento(self, p, usuario, accion, nota, gasto_id=None):
        self.db.add(E(proyecto_id=p.id, actor_id=usuario.id, accion=accion, etapa=p.etapa,
                      nota=nota, gasto_id=gasto_id))
        auditoria = {"CREADO": "PROYECTO_CREADO", "VINCULADO": "PROYECTO_GASTO_VINCULADO",
                     "DESVINCULADO": "PROYECTO_GASTO_DESVINCULADO"}.get(accion, "PROYECTO_ETAPA_MODIFICADA")
        registrar_accion_consorcio(self.db, usuario.id, auditoria, p.id, p.consorcio_id)

    def crear(self, cid, usuario, data):
        self.acceso(cid, usuario, True)
        p = P(consorcio_id=cid, **data.model_dump())
        self.db.add(p)
        self.db.flush()
        self.evento(p, usuario, "CREADO", "Proyecto registrado")
        self.db.commit()
        return self.resumenes(cid, [p])[0]

    def cambiar(self, cid, pid, usuario, data):
        self.acceso(cid, usuario, True)
        p = self.proyecto(cid, pid, True)
        if data.version != p.version:
            raise HTTPException(409, "El proyecto cambió. Actualizá antes de continuar.")
        accion = data.accion
        if accion == "REABRIR" and p.cancelado:
            p.cancelado = False
        elif p.cancelado:
            raise HTTPException(409, "El proyecto está cancelado")
        elif accion == "AVANZAR" and p.etapa < 4:
            p.etapa += 1
        elif accion == "RETROCEDER" and p.etapa > 0:
            p.etapa -= 1
        elif accion == "CANCELAR" and p.etapa < 4:
            p.cancelado = True
        else:
            raise HTTPException(409, "El cambio no corresponde a la etapa actual")
        p.version += 1
        self.evento(p, usuario, accion, data.nota)
        self.db.commit()
        return self.resumenes(cid, [p])[0]

    def gastos(self, cid, pid, usuario, limite=20, antes_de=None, disponibles=False, buscar=None):
        self.acceso(cid, usuario, disponibles)
        self.proyecto(cid, pid)
        q = select(Gasto).where(Gasto.consorcio_id == cid)
        if disponibles:
            q = q.where(~select(V.gasto_id).where(V.gasto_id == Gasto.id).exists())
            if buscar:
                if buscar.startswith("#") and buscar[1:].isdigit() and len(buscar) <= 11:
                    q = q.where(Gasto.id == int(buscar[1:]))
                else:
                    q = q.where(Gasto.concepto.icontains(buscar, autoescape=True))
        else:
            q = q.join(V, V.gasto_id == Gasto.id).where(V.proyecto_id == pid)
        if antes_de is not None:
            q = q.where(Gasto.id < antes_de)
        filas = list(self.db.scalars(q.order_by(Gasto.id.desc()).limit(limite+1)))
        return dict(items=filas[:limite], siguiente=filas[limite-1].id if len(filas)>limite else None)

    def vincular(self, cid, pid, usuario, data, quitar=False):
        self.acceso(cid, usuario, True)
        p = self.proyecto(cid, pid, True)
        # El importe nunca se recibe del cliente; se conserva el gasto original.
        g = self.db.scalar(select(Gasto).where(Gasto.id == data.gasto_id, Gasto.consorcio_id == cid).with_for_update())
        if g is None:
            raise HTTPException(404, "Gasto no encontrado")
        v = self.db.get(V, g.id)
        if quitar:
            if v is None or v.proyecto_id != p.id:
                raise HTTPException(404, "Vínculo no encontrado")
            self.db.delete(v)
        else:
            if v is not None:
                raise HTTPException(409, "El gasto ya está vinculado a un proyecto")
            self.db.add(V(gasto_id=g.id, proyecto_id=p.id))
        p.version += 1
        self.evento(p, usuario, "DESVINCULADO" if quitar else "VINCULADO", data.nota, g.id)
        try:
            self.db.commit()
        except IntegrityError:
            self.db.rollback()
            raise HTTPException(409, "El vínculo cambió. Actualizá antes de continuar.")
        return self.resumenes(cid, [p])[0]

    def historial(self, cid, pid, usuario, limite=20, antes_de=None):
        admin = self.acceso(cid, usuario)
        self.proyecto(cid, pid)
        q = select(E).where(E.proyecto_id == pid)
        if antes_de is not None:
            q = q.where(E.id < antes_de)
        filas = list(self.db.scalars(q.order_by(E.id.desc()).limit(limite+1)))
        actores = dict(self.db.execute(select(Usuario.id, Usuario.nombre).where(Usuario.id.in_({e.actor_id for e in filas[:limite]}))).all()) if admin and filas else {}
        return dict(items=[dict(id=e.id, accion=e.accion, etapa=e.etapa, nota=e.nota,
                               gasto_id=e.gasto_id, actor_id=e.actor_id if admin else None,
                               actor_nombre_actual=actores.get(e.actor_id),
                               creado_en=e.creado_en) for e in filas[:limite]],
                    siguiente=filas[limite-1].id if len(filas)>limite else None)
