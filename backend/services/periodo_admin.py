"""Shared calendar-month boundaries for administrator reports."""
from datetime import UTC, datetime
from zoneinfo import ZoneInfo

from fastapi import HTTPException

ARGENTINA = ZoneInfo("America/Argentina/Buenos_Aires")


def limites_mes(mes: str | None) -> tuple[datetime, datetime] | None:
    if mes is None:
        return None
    try:
        inicio = datetime.strptime(mes, "%Y-%m").replace(tzinfo=ARGENTINA)
        if inicio.strftime("%Y-%m") != mes or not 2000 <= inicio.year <= 2099:
            raise ValueError
        fin = inicio.replace(year=inicio.year + (inicio.month == 12),
                             month=1 if inicio.month == 12 else inicio.month + 1)
    except ValueError:
        raise HTTPException(422, "Mes inválido. Usá AAAA-MM entre 2000 y 2099.") from None
    return inicio.astimezone(UTC), fin.astimezone(UTC)


def filtros_mes(columna, mes: str | None):
    limites = limites_mes(mes)
    return (columna >= limites[0], columna < limites[1]) if limites else ()
