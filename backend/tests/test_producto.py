from decimal import Decimal

import pytest
from pydantic import ValidationError

from schemas.producto import ProductoCreate


def test_producto_con_precio_valido():
    producto = ProductoCreate(
        nombre="Agua mineral",
        precio=Decimal("1500.00"),
        stock=10
    )

    assert producto.precio == Decimal("1500.00")


def test_producto_con_precio_negativo():
    with pytest.raises(ValidationError):
        ProductoCreate(
            nombre="Agua mineral",
            precio=Decimal("-100.00"),
            stock=10
        )