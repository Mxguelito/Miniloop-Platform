"""Authorize history against current roles, not just historical recipients."""
import hashlib
import json
from datetime import datetime, timezone

from sqlalchemy import and_, or_, select, update, func
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.dialects.sqlite import insert as sqlite_insert
from models.notificacion import Notificacion as N, ActividadVista as V
from models.usuario_comercio import UsuarioComercio as C
from models.usuario_consorcio import UsuarioConsorcio as M
from models.suscripcion import Suscripcion as S
from models.repartidor import Repartidor as R
from models.unidad import Unidad as U
from models.usuario import Usuario
from services.actividad_service import listar_actividad


def visible(usuario_id):
    ahora = datetime.now(timezone.utc)
    miembros = select(M.consorcio_id).where(M.usuario_id == usuario_id,
        select(S.id).where(S.consorcio_id == M.consorcio_id, S.estado == "ACTIVA",
            S.fecha_inicio <= ahora, S.fecha_vencimiento > ahora).exists())
    return and_(N.usuario_id == usuario_id, or_(
        and_(N.alcance == "usuario", N.recurso_id == usuario_id),
        and_(N.alcance == "plataforma_admin", select(Usuario.id).where(Usuario.id == usuario_id, Usuario.estado == "ACTIVO", Usuario.rol_global == "SUPER_ADMIN").exists()),
        and_(N.alcance == "comercio", N.recurso_id.in_(select(C.comercio_id).where(
            C.usuario_id == usuario_id, C.rol == "PROPIETARIO"))),
        and_(N.alcance == "consorcio", N.recurso_id.in_(miembros)),
        and_(N.alcance == "consorcio_admin", N.recurso_id.in_(miembros.where(M.rol == "ADMINISTRADOR"))),
        and_(N.alcance == "unidad", N.recurso_id.in_(select(U.id).join(M,
            and_(M.unidad_id == U.id, M.consorcio_id == U.consorcio_id)).where(
                M.usuario_id == usuario_id, U.consorcio_id.in_(miembros)))),
        and_(N.alcance == "repartidor", N.recurso_id.in_(select(R.id).where(
            R.usuario_id == usuario_id, R.estado == "ACTIVO"))),
    ))


def historial(db, usuario_id, antes=None, limite=50):
    condicion = visible(usuario_id)
    query = select(N).where(condicion)
    if antes is not None:
        query = query.where(N.id < antes)
    filas = db.scalars(query.order_by(N.id.desc()).limit(limite + 1)).all()
    items = [dict(id=x.id, area=x.area, titulo=x.titulo, detalle=x.detalle, ruta=x.ruta,
                  creada_en=x.creada_en, leida=x.leida_en is not None) for x in filas[:limite]]
    return dict(items=items, siguiente=items[-1]["id"] if len(filas) > limite else None,
                sin_leer=db.scalar(select(func.count()).select_from(N).where(condicion, N.leida_en.is_(None))),)


def leer(db, usuario_id, ids, hasta=None):
    condicion = N.id.in_(ids) if hasta is None else N.id <= hasta
    db.execute(update(N).where(visible(usuario_id), condicion, N.leida_en.is_(None))
               .values(leida_en=datetime.now(timezone.utc)))
    db.commit()


def clave(item):
    return json.dumps([item["clave"], item["version"]], ensure_ascii=False, separators=(",", ":"))


def huella(key):
    return hashlib.sha256(key.encode()).hexdigest()


def actividad_con_vistas(db, usuario_id):
    resultado = listar_actividad(db, usuario_id)
    claves = {huella(clave(i)): clave(i) for i in resultado["items"]}
    vistas = db.scalars(select(V.huella).where(V.usuario_id == usuario_id, V.huella.in_(claves))).all()
    resultado["vistos"] = [claves[v] for v in vistas]
    return resultado


def guardar_vistas(db, usuario_id, keys):
    autorizadas = {clave(i) for i in listar_actividad(db, usuario_id)["items"]}
    filas = [dict(usuario_id=usuario_id, huella=huella(k)) for k in set(keys) & autorizadas]
    if filas:
        insert = sqlite_insert if db.bind.dialect.name == "sqlite" else pg_insert
        db.execute(insert(V).values(filas).on_conflict_do_nothing())
        db.commit()
