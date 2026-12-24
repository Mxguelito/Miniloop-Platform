"""Offline, explicit bootstrap for the first global administrator."""
import argparse
from sqlalchemy import func, select, update
from sqlalchemy.engine import Connection
from models.usuario import Usuario


def habilitar_primer_admin(conn: Connection, email: str, aplicar: bool = False) -> str:
    tabla = Usuario.__table__
    if conn.dialect.name == "postgresql":
        conn.execute(select(func.pg_advisory_xact_lock(918247317)))
    candidato = conn.execute(select(tabla.c.id, tabla.c.estado, tabla.c.rol_global)
                             .where(tabla.c.email == email.strip()).with_for_update()).one_or_none()
    if candidato is None:
        raise ValueError("No existe la cuenta indicada; registrala primero.")
    if candidato.estado != "ACTIVO":
        raise ValueError("La cuenta debe estar activa.")
    if candidato.rol_global == "SUPER_ADMIN":
        return "La cuenta ya es superadministradora."
    if conn.scalar(select(func.count()).select_from(tabla).where(tabla.c.rol_global == "SUPER_ADMIN")):
        raise ValueError("Ya existe un superadministrador. No se permiten altas adicionales por este comando.")
    if candidato.rol_global != "USUARIO":
        raise ValueError("Rol inesperado; revisar la cuenta.")
    if not aplicar:
        return "Cuenta apta. Simulación: no se cambió ningún permiso."
    conn.execute(update(tabla).where(tabla.c.id == candidato.id, tabla.c.rol_global == "USUARIO")
                 .values(rol_global="SUPER_ADMIN"))
    return "Primer superadministrador habilitado. Volvé a iniciar sesión."


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--email", required=True, help="Email exacto de una cuenta existente")
    parser.add_argument("--database", required=True, help="Nombre esperado de la base de datos")
    parser.add_argument("--apply", action="store_true", help="Aplicar el cambio; sin esta opción solo se verifica")
    args = parser.parse_args()
    from database import engine
    if engine.url.database != args.database:
        parser.exit(2, "La base configurada no coincide con --database. No se realizó ningún cambio.\n")
    try:
        with engine.begin() as conn:
            resultado = habilitar_primer_admin(conn, args.email, args.apply)
    except ValueError as e:
        parser.exit(2, str(e) + "\n")
    print(resultado)


if __name__ == "__main__":
    main()
