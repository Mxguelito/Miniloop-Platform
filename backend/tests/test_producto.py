
from decimal import Decimal

import pytest
from pydantic import ValidationError

from schemas.producto import ProductoCreate


# CP01: Crear producto con datos válidos
def test_producto_con_precio_valido():
    producto = ProductoCreate(
        nombre="Agua mineral",
        precio=Decimal("1500.00"),
        stock=10
    )

    assert producto.precio == Decimal("1500.00")
    assert producto.stock == 10


# CP02: Rechazar precio negativo
def test_producto_con_precio_negativo():
    with pytest.raises(ValidationError):
        ProductoCreate(
            nombre="Agua mineral",
            precio=Decimal("-100.00"),
            stock=10
        )


# CP03: Rechazar precio igual a cero
def test_producto_con_precio_cero():
    with pytest.raises(ValidationError):
        ProductoCreate(
            nombre="Agua mineral",
            precio=Decimal("0.00"),
            stock=10
        )


# CP04: Rechazar stock negativo
def test_producto_con_stock_negativo():
    with pytest.raises(ValidationError):
        ProductoCreate(
            nombre="Agua mineral",
            precio=Decimal("1500.00"),
            stock=-1
        )


# CP05: Rechazar datos obligatorios faltantes
def test_producto_sin_nombre():
    with pytest.raises(ValidationError):
        ProductoCreate(
            precio=Decimal("1500.00"),
            stock=10
        )
