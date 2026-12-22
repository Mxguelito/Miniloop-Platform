from types import SimpleNamespace
from unittest.mock import MagicMock
import pytest
from fastapi import HTTPException
from services.cierre_liquidacion_service import CierreLiquidacionService
from services.liquidacion_pdf_service import LiquidacionPdfService

def test_cierre_rechaza_no_administrador():
    service = CierreLiquidacionService(MagicMock())
    service.repository.es_administrador = MagicMock(return_value=False)
    with pytest.raises(HTTPException) as error:
        service.cerrar(1, 2, SimpleNamespace(id=3))
    assert error.value.status_code == 403

def test_aclaracion_rechaza_no_administrador():
    service = CierreLiquidacionService(MagicMock())
    service.repository.es_administrador = MagicMock(return_value=False)
    with pytest.raises(HTTPException) as error:
        service.aclarar(1, 2, SimpleNamespace(id=3), "Nota")
    assert error.value.status_code == 403

def test_pdf_historico_genera_documento():
    datos = dict(consorcio="Edificio de prueba", direccion="Calle 123",
        mes=11, anio=2026, cerrado_en="2026-12-01", saldo_inicial="100",
        total_ingresos="500", total_gastos="200", saldo_final="400",
        ingresos=[dict(fecha="2026-11-01", concepto="Pago", monto="500", tipo="EXPENSA")],
        gastos=[], expensas=[], observaciones="Prueba")
    for admin in (True, False):
        pdf = LiquidacionPdfService.render(datos, 1, admin, None)
        assert pdf.startswith(b"%PDF-")
        assert pdf.rstrip().endswith(b"%%EOF")
