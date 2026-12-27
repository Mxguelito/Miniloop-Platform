from types import SimpleNamespace
from unittest.mock import MagicMock
import pytest
from fastapi import HTTPException
from pydantic import ValidationError
from services.solicitud_consorcio_service import SolicitudConsorcioService
from services.documento_consorcio_service import DocumentoConsorcioService
from schemas.solicitud_consorcio import SolicitudCreate, SolicitudUpdate

usuario = SimpleNamespace(id=7)


@pytest.mark.parametrize("service_class", [SolicitudConsorcioService, DocumentoConsorcioService])
def test_externo_no_lista(service_class):
    service = service_class(MagicMock())
    service.consorcios = MagicMock()
    service.consorcios.es_miembro.return_value = False
    with pytest.raises(HTTPException) as exc:
        service.listar(1, usuario)
    assert exc.value.status_code == 403
    service.db.scalars.assert_not_called()


def test_propietario_no_actualiza_solicitud():
    service = SolicitudConsorcioService(MagicMock())
    service.acceso = MagicMock(return_value=False)
    with pytest.raises(HTTPException) as exc:
        service.actualizar(1, 2, usuario, SolicitudUpdate(estado="RESUELTA", respuesta="Reparado"))
    assert exc.value.status_code == 403
    service.db.commit.assert_not_called()


def test_solicitud_ajena_no_actualiza():
    service = SolicitudConsorcioService(MagicMock())
    service.acceso = MagicMock(return_value=True)
    service.db.scalar.return_value = None
    with pytest.raises(HTTPException) as exc:
        service.actualizar(1, 2, usuario, SolicitudUpdate(estado="RESUELTA", respuesta="Reparado"))
    assert exc.value.status_code == 404
    service.db.commit.assert_not_called()


def test_propietario_no_publica_documento():
    service = DocumentoConsorcioService(MagicMock())
    service.consorcios = MagicMock()
    service.consorcios.es_administrador.return_value = False
    with pytest.raises(HTTPException) as exc:
        service.publicar(1, usuario, "Acta", "ACTA", b"%PDF-1.4\n%%EOF")
    assert exc.value.status_code == 403
    service.db.add.assert_not_called()


def test_documento_ajeno_no_descarga():
    service = DocumentoConsorcioService(MagicMock())
    service.acceso = MagicMock()
    service.db.scalar.return_value = None
    with pytest.raises(HTTPException) as exc:
        service.obtener(1, 2, usuario)
    assert exc.value.status_code == 404


def test_documento_invalido():
    service = DocumentoConsorcioService(MagicMock())
    service.acceso = MagicMock()
    with pytest.raises(HTTPException) as exc:
        service.publicar(1, usuario, "Acta", "ACTA", b"not a pdf")
    assert exc.value.status_code == 422
    service.db.add.assert_not_called()


def test_solicitud_vacia():
    with pytest.raises(ValidationError):
        SolicitudCreate(titulo=" ", descripcion="Contenido", categoria="OTRO")


def test_historial_documental_reservado_al_administrador():
    service = DocumentoConsorcioService(MagicMock())
    service.consorcios = MagicMock()
    service.consorcios.es_administrador.return_value = False
    with pytest.raises(HTTPException) as exc:
        service.historial(1, usuario)
    assert exc.value.status_code == 403
    service.db.scalars.assert_not_called()


def test_documento_no_confirma_publicacion_si_falla_registro():
    service = DocumentoConsorcioService(MagicMock())
    service.acceso = MagicMock()
    # Simulate the database assigning the document identity during flush.
    def asignar_id():
        service.db.add.call_args_list[0].args[0].id = 42
    service.db.flush.side_effect = asignar_id
    service.db.commit.side_effect = RuntimeError("error de persistencia")
    with pytest.raises(RuntimeError, match="error de persistencia"):
        service.publicar(1, usuario, "Acta", "ACTA", b"%PDF-1.4\n%%EOF")
    service.db.rollback.assert_called_once()
    assert service.db.add.call_count == 3
    auditoria = service.db.add.call_args_list[2].args[0]
    assert (auditoria.accion, auditoria.objeto_id, auditoria.consorcio_id) == ("DOCUMENTO_PUBLICADO", 42, 1)
