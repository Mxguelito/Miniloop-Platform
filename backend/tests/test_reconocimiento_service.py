from datetime import date
from types import SimpleNamespace
from services.reconocimiento_service import ReconocimientoService

def fila(unidad, mes, dia, estado="PAGADA"):
    return SimpleNamespace(unidad_id=unidad, anio=2026, mes=mes,
        estado=estado, fecha_pago=date(2026,mes,dia) if dia else None)

def test_constancia_tres_meses():
    r = ReconocimientoService.calcular([fila(1,m,1) for m in (1,2,3)], date(2026,3,20))
    assert r["meses_consecutivos"] == 3
    assert "CONSTANCIA" in r["reconocimientos"]

def test_constancia_no_salta_periodos():
    r = ReconocimientoService.calcular([fila(1,1,1),fila(1,3,1)], date(2026,3,20))
    assert r["meses_consecutivos"] == 1

def test_primeros_pagos_empates_y_unidad_incompleta():
    filas = [fila(1,3,2),fila(2,3,2),fila(3,3,5),fila(4,3,1),fila(4,3,None,"PENDIENTE")]
    hoy = date(2026,3,20)
    assert ReconocimientoService.primeros_pagos(filas,1,hoy) == 1
    assert ReconocimientoService.primeros_pagos(filas,2,hoy) == 1
    assert ReconocimientoService.primeros_pagos(filas,3,hoy) == 3
    assert ReconocimientoService.primeros_pagos(filas,4,hoy) is None
