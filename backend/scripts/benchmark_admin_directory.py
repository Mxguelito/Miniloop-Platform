"""Synthetic directory benchmark; always uses an isolated in-memory SQLite database."""
from time import perf_counter

from sqlalchemy import create_engine, text
from sqlalchemy.orm import Session

from main import app as _app  # register application models
from database import Base
from models.consorcio import Consorcio
from models.unidad import Unidad
from models.usuario_consorcio import UsuarioConsorcio
from models.suscripcion import Suscripcion
from services.directorio_plataforma_service import consultar_directorio


def main():
    engine = create_engine("sqlite://")
    try:
        Base.metadata.create_all(engine, tables=[m.__table__ for m in
            (Consorcio, Unidad, UsuarioConsorcio, Suscripcion)])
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
        with Session(engine) as db:
            for label, options, expected in [
                ("primera página", {}, (1000000, 1000000)),
                ("página 40000", {"pagina": 40000}, (1000000, 25)),
                ("ID exacto", {"registro_id": 543210}, (1, 543210)),
                ("pendientes", {"estado": "PENDIENTE_PAGO"}, (100000, 1000000)),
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
