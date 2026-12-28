"""Synthetic directory benchmark; always uses an isolated in-memory SQLite database."""
from time import perf_counter

from sqlalchemy import create_engine, text
from sqlalchemy.orm import Session

from main import app as _app  # register application models
from database import Base
from models.consorcio import Consorcio
from models.zona import Zona
from models.zona_comercial_consorcio import ZonaComercialConsorcio
from models.plan import Plan
from models.unidad import Unidad
from models.usuario_consorcio import UsuarioConsorcio
from models.suscripcion import Suscripcion
from services.directorio_plataforma_service import consultar_directorio


def main():
    engine = create_engine("sqlite://")
    try:
        Base.metadata.create_all(engine, tables=[m.__table__ for m in
            (Consorcio, Unidad, UsuarioConsorcio, Suscripcion, Plan, Zona, ZonaComercialConsorcio)])
        with engine.begin() as conn:
            conn.execute(text("""
                WITH RECURSIVE numbers(n) AS (
                    SELECT 1 UNION ALL SELECT n+1 FROM numbers WHERE n<1000000
                )
                INSERT INTO consorcios (id, nombre, direccion, estado)
                SELECT n, 'Consorcio ficticio ' || n, 'Ficticia',
                    CASE WHEN n%10=0 THEN 'PENDIENTE_PAGO' ELSE 'ACTIVO' END
                FROM numbers
            """))
            conn.execute(text("INSERT INTO zonas (id, nombre, estado) VALUES (1, 'Barrio A', 'ACTIVA'), (2, 'Barrio B', 'ACTIVA')"))
            conn.execute(text("""
                INSERT INTO zonas_comerciales_consorcios (consorcio_id, zona_id)
                SELECT id, CASE WHEN id%4=0 THEN 1 ELSE 2 END FROM consorcios WHERE id%2=0
            """))
        with Session(engine) as db:
            for label, options, expected in [
                ("primera página", {}, (1000000, 1000000)),
                ("página 40000", {"pagina": 40000}, (1000000, 25)),
                ("ID exacto", {"registro_id": 543210}, (1, 543210)),
                ("pendientes", {"estado": "PENDIENTE_PAGO"}, (100000, 1000000)),
                ("zona exacta", {"zona_id": 1}, (250000, 1000000)),
                ("sin zona activa", {"sin_zona_activa": True}, (500000, 999999)),
            ]:
                start = perf_counter()
                r = consultar_directorio(db, "consorcios", **options)
                elapsed = perf_counter() - start
                assert (r["total"], r["registros"][0]["id"]) == expected
                assert len(r["registros"]) <= 25
                print(f"{label}: {r['total']:,} coincidencias; {len(r['registros'])} registros; {elapsed:.3f} s")
    finally:
        engine.dispose()


if __name__ == "__main__":
    main()
