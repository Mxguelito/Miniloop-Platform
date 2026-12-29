from hashlib import sha256
import json
from datetime import UTC, datetime

import main  # register models
import pytest
from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool
from models.auditoria_admin import AuditoriaAdmin
from models.usuario import Usuario
from services.auditoria_admin_service import consultar_auditoria, exportar_eventos, registrar_accion_admin


def test_export_page_minimal_and_targeted():
    engine = create_engine("sqlite://", poolclass=StaticPool)
    Usuario.__table__.create(engine)
    AuditoriaAdmin.__table__.create(engine)
    with Session(engine) as db:
        db.add(Usuario(id=1,nombre="Nombre reservado",email="private@example.test",password_hash="test",rol_global="SUPER_ADMIN"))
        db.commit()
        for i in range(1,4):
            registrar_accion_admin(db,1,"PEDIDO_CREADO",i)
        db.commit()
        result=consultar_auditoria(db,25,None,None,identidad_actual=True,objeto_tipo="PEDIDO",objeto_id=2)
        assert len(result["items"])==1
        evento=result["items"][0]
        assert evento["objeto_id"]==2
        with pytest.raises(ValueError):
            exportar_eventos(db,1,[evento["id"],999])
        assert len(db.scalars(select(AuditoriaAdmin)).all())==3
        export=exportar_eventos(db,1,[evento["id"]])
        assert sha256(export["contenido"].encode()).hexdigest()==export["sha256"]
        assert "Nombre reservado" not in export["contenido"] and "private@example.test" not in export["contenido"]
        assert json.loads(export["contenido"])["eventos"][0]["objeto_id"]==2
        log=db.scalars(select(AuditoriaAdmin).where(AuditoriaAdmin.accion=="AUDITORIA_EXPORTADA")).one()
        assert log.objeto_id==evento["id"] and log.actor_id==1
    engine.dispose()
