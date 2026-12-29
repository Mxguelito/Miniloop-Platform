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


from datetime import date
from decimal import Decimal
from unittest.mock import patch
from copy import deepcopy

def test_cierre_concilia_cobros_sin_duplicarlos():
    db = MagicMock()
    liquidacion = SimpleNamespace(id=2, mes=11, anio=2020, cierre_historico=None, estado="GENERADA")
    db.scalar.return_value = liquidacion
    db.get.return_value = SimpleNamespace(nombre="Prueba", direccion="Calle 123")
    def movimiento(id, monto, fecha, tipo=None):
        return SimpleNamespace(id=id, monto=Decimal(monto), fecha=fecha, concepto="Prueba", tipo=tipo)
    ingresos = [movimiento(1,"100",date(2020,10,1)), movimiento(2,"80",date(2020,11,5),"EXPENSA")]
    gastos = [movimiento(3,"20",date(2020,11,6))]
    db.scalars.side_effect = [SimpleNamespace(all=lambda: ingresos), SimpleNamespace(all=lambda: gastos), [], []]
    expensa = SimpleNamespace(id=4, unidad_id=5, mes=11, anio=2020, monto=Decimal("80"), estado="PAGADA", fecha_pago=date(2020,11,5))
    db.execute.side_effect = [SimpleNamespace(all=lambda: [(expensa,"A")]), SimpleNamespace(all=lambda: []), SimpleNamespace(all=lambda: []), SimpleNamespace(all=lambda: []), SimpleNamespace(all=lambda: [("USUARIO", "ADMINISTRADOR")])]
    service = CierreLiquidacionService(db)
    service.repository.es_administrador = MagicMock(return_value=True)
    with patch("services.cierre_liquidacion_service.SuscripcionService"):
        service.cerrar(1,2,SimpleNamespace(id=3))
        original = deepcopy(liquidacion.cierre_historico)
        assert Decimal(original["saldo_final"]) == Decimal("160")
        assert Decimal(original["recaudacion"]["diferencia_conciliacion"]) == 0
        assert Decimal(original["recaudacion"]["cobros_periodo"]) == 80
        expensa.monto = Decimal("999")
        with pytest.raises(HTTPException) as error:
            service.cerrar(1,2,SimpleNamespace(id=3))
        assert error.value.status_code == 409
        assert liquidacion.cierre_historico == original
    db.commit.assert_called_once()

def test_aclaracion_conserva_cierre_original():
    db = MagicMock()
    liquidacion = SimpleNamespace(cierre_historico={"saldo_final":"100"}, aclaraciones=None)
    db.scalar.return_value = liquidacion
    service = CierreLiquidacionService(db)
    service.repository.es_administrador = MagicMock(return_value=True)
    with patch("services.cierre_liquidacion_service.SuscripcionService"):
        service.aclarar(1,2,SimpleNamespace(id=3),"Primera nota")
        service.aclarar(1,2,SimpleNamespace(id=3),"Segunda nota")
    assert liquidacion.cierre_historico == {"saldo_final":"100"}
    assert [n["numero"] for n in liquidacion.aclaraciones] == [1,2]


def test_cierre_conciliacion_abonos_parciales():
    db = MagicMock()
    liquidacion = SimpleNamespace(id=2, mes=11, anio=2020, cierre_historico=None, estado="GENERADA")
    db.scalar.return_value = liquidacion
    db.get.return_value = SimpleNamespace(nombre="Prueba", direccion="Calle 123")
    expensa = SimpleNamespace(id=4, unidad_id=5, mes=10, anio=2020, monto=Decimal("100"), estado="PENDIENTE", fecha_pago=None)
    ingresos = [
        SimpleNamespace(id=1, monto=Decimal("20"), fecha=date(2020,10,1), concepto="Abono", tipo="EXPENSA",expensa_id=4,recargo_id=None),
        SimpleNamespace(id=2, monto=Decimal("30"), fecha=date(2020,11,5), concepto="Abono", tipo="EXPENSA",expensa_id=4,recargo_id=None),
    ]
    db.scalars.side_effect = [SimpleNamespace(all=lambda: ingresos), SimpleNamespace(all=lambda: []), [], []]
    db.execute.side_effect = [SimpleNamespace(all=lambda: [(expensa,"A")]), SimpleNamespace(all=lambda: []),
                              SimpleNamespace(all=lambda: []), SimpleNamespace(all=lambda: []), SimpleNamespace(all=lambda: [("USUARIO", "ADMINISTRADOR")])]
    service = CierreLiquidacionService(db)
    service.repository.es_administrador = MagicMock(return_value=True)
    with patch("services.cierre_liquidacion_service.SuscripcionService"):
        service.cerrar(1,2,SimpleNamespace(id=3))
    resumen = liquidacion.cierre_historico["recaudacion"]
    assert Decimal(resumen["deuda_anterior_pendiente"]) == Decimal("50")
    assert Decimal(resumen["recuperacion_deuda"]) == Decimal("30")
    assert Decimal(resumen["diferencia_conciliacion"]) == 0
    pdf = LiquidacionPdfService.render(liquidacion.cierre_historico, 2, False, 5)
    assert pdf.startswith(b"%PDF-")
