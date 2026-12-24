"""Read-only readiness check for the API and its schema."""
from functools import lru_cache
from pathlib import Path

from alembic.config import Config
from alembic.migration import MigrationContext
from alembic.script import ScriptDirectory
from alembic.util import CommandError
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session


@lru_cache(maxsize=1)
def revisiones_esperadas() -> frozenset[str]:
    config = Config(str(Path(__file__).resolve().parents[1] / "alembic.ini"))
    return frozenset(ScriptDirectory.from_config(config).get_heads())


def base_lista(db: Session) -> bool:
    """A live connection and exactly the migration heads shipped with the API."""
    try:
        esperadas = revisiones_esperadas()
        actuales = frozenset(MigrationContext.configure(db.connection()).get_current_heads())
        return bool(esperadas) and actuales == esperadas
    except (SQLAlchemyError, CommandError, OSError):
        return False
