from io import StringIO
from pathlib import Path

from alembic import command
from alembic.config import Config


def consultar_migraciones(operacion: str) -> set[str]:
    salida = StringIO()

    configuracion = Config(
        str(Path(__file__).with_name("alembic.ini")),
        stdout=salida,
    )

    if operacion == "current":
        command.current(configuracion)
    elif operacion == "heads":
        command.heads(configuracion)
    else:
        raise ValueError("Operación no permitida")

    return {
        linea.split()[0]
        for linea in salida.getvalue().splitlines()
        if linea.strip()
    }


def main() -> None:
    print()
    print("=" * 50)
    print("        MINILOOP - ESTADO DE MIGRACIONES")
    print("=" * 50)

    actuales = consultar_migraciones("current")
    ultimas = consultar_migraciones("heads")

    print()
    print(f"Version actual : {', '.join(sorted(actuales)) or 'Sin revision'}")
    print(f"Ultima version : {', '.join(sorted(ultimas)) or 'Sin revision'}")
    print()

    if actuales and actuales == ultimas:
        print("ESTADO: BASE ACTUALIZADA")
        print("No hay migraciones pendientes.")
    else:
        print("ESTADO: REVISAR MIGRACIONES")
        print("Las revisiones actuales no coinciden con las esperadas.")

    print()
    print("=" * 50)


if __name__ == "__main__":
    main()