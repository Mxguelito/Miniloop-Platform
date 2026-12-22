from datetime import datetime
from zoneinfo import ZoneInfo
from collections import defaultdict
from fastapi import HTTPException
from sqlalchemy import select
from models.expensa import Expensa
from models.usuario_consorcio import UsuarioConsorcio
from models.usuario import Usuario
from models.unidad import Unidad
from repositories.consorcio_repository import ConsorcioRepository
from services.suscripcion_service import SuscripcionService


class ReconocimientoService:
    def __init__(self, db):
        self.db = db

    def obtener(self, consorcio_id, usuario_id):
        repo = ConsorcioRepository(self.db)
        if not repo.es_miembro(consorcio_id, usuario_id):
            raise HTTPException(403, "Sin acceso")
        SuscripcionService(self.db).validar_acceso(consorcio_id)
        unidad = repo.obtener_unidad_usuario(consorcio_id, usuario_id)
        if unidad is None:
            return {"meses_consecutivos": 0, "reconocimientos": [], "unidad_asignada": False}
        filas = self.db.scalars(select(Expensa).join(Unidad, Unidad.id == Expensa.unidad_id)
            .where(Unidad.consorcio_id == consorcio_id, Expensa.unidad_id == unidad)).all()
        hoy = datetime.now(ZoneInfo("America/Argentina/Buenos_Aires")).date()
        resultado = self.calcular(filas, hoy)
        comunidad = self.db.scalars(select(Expensa).join(Unidad, Unidad.id == Expensa.unidad_id)
            .where(Unidad.consorcio_id == consorcio_id, Expensa.anio == hoy.year,
                   Expensa.mes == hoy.month)).all()
        puesto = self.primeros_pagos(comunidad, unidad, hoy)
        if puesto is not None and puesto <= 3:
            resultado["reconocimientos"].append("PAGO_DESTACADO")
        return {**resultado, "unidad_asignada": True,
                "puesto_pago": puesto if puesto is not None and puesto <= 3 else None}

    @staticmethod
    def primeros_pagos(filas, unidad, hoy):
        grupos = defaultdict(list)
        for fila in filas:
            grupos[fila.unidad_id].append(fila)
        fechas = {uid: max(x.fecha_pago for x in grupo)
                  for uid, grupo in grupos.items()
                  if all(x.estado == "PAGADA" and x.fecha_pago is not None
                         and x.fecha_pago <= hoy for x in grupo)}
        if unidad not in fechas:
            return None
        return 1 + sum(fecha < fechas[unidad] for fecha in fechas.values())

    @staticmethod
    def calcular(filas, hoy):
        periodos = defaultdict(list)
        actual = hoy.year * 12 + hoy.month - 1
        for fila in filas:
            if fila.anio and fila.mes and 1 <= fila.mes <= 12:
                periodo = fila.anio * 12 + fila.mes - 1
                if periodo <= actual:
                    periodos[periodo].append(fila)
        def pagado(periodo):
            return bool(periodos.get(periodo)) and all(
                x.estado == "PAGADA" and x.fecha_pago is not None and x.fecha_pago <= hoy
                for x in periodos[periodo])
        cursor = actual if pagado(actual) else actual - 1
        racha = 0
        while pagado(cursor):
            racha += 1
            cursor -= 1
        premios = []
        if racha >= 3:
            premios.append("CONSTANCIA")
        if racha >= 6:
            premios.append("CONSTANCIA_EJEMPLAR")
        if racha >= 12:
            premios.append("COMPROMISO_ANUAL")
        return {"meses_consecutivos": racha, "reconocimientos": premios}


    def _relacion(self, consorcio_id, usuario_id):
        relacion = self.db.scalar(select(UsuarioConsorcio).where(
            UsuarioConsorcio.consorcio_id == consorcio_id,
            UsuarioConsorcio.usuario_id == usuario_id))
        if relacion is None:
            raise HTTPException(403, "Sin acceso")
        SuscripcionService(self.db).validar_acceso(consorcio_id)
        return relacion

    def participar(self, consorcio_id, usuario_id, aceptar):
        relacion = self._relacion(consorcio_id, usuario_id)
        if aceptar and relacion.unidad_id is None:
            raise HTTPException(422, "Necesitás una unidad asignada")
        relacion.ranking_voluntario = aceptar
        self.db.commit()
        return {"participa": aceptar}

    def ranking(self, consorcio_id, usuario_id):
        relacion = self._relacion(consorcio_id, usuario_id)
        hoy = datetime.now(ZoneInfo("America/Argentina/Buenos_Aires")).date()
        filas = self.db.scalars(select(Expensa).join(Unidad, Unidad.id == Expensa.unidad_id)
            .where(Unidad.consorcio_id == consorcio_id, Expensa.anio == hoy.year,
                   Expensa.mes == hoy.month)).all()
        participantes = self.db.execute(select(UsuarioConsorcio.unidad_id, Usuario.nombre)
            .join(Usuario, Usuario.id == UsuarioConsorcio.usuario_id)
            .where(UsuarioConsorcio.consorcio_id == consorcio_id,
                   UsuarioConsorcio.ranking_voluntario.is_(True),
                   UsuarioConsorcio.unidad_id.is_not(None))).all()
        # Only consenting names; never expose unit identifiers or financial amounts.
        destacados = []
        for unidad, nombre in participantes:
            puesto = self.primeros_pagos(filas, unidad, hoy)
            if puesto is not None and puesto <= 3:
                destacados.append({"nombre": nombre, "puesto": puesto})
        destacados.sort(key=lambda x: (x["puesto"], x["nombre"].casefold()))
        return {"participa": relacion.ranking_voluntario, "mes": hoy.month,
                "anio": hoy.year, "destacados": destacados}
