from io import BytesIO
import pytest
from fastapi import HTTPException
from PIL import Image
from services.comprobante_expensa_service import validar_archivo, MAX_BYTES


def test_imagen():
    buffer = BytesIO()
    Image.new("RGB", (100, 100)).save(buffer, "PNG")
    data, tipo = validar_archivo(buffer.getvalue())
    assert tipo == "image/jpeg"
    assert Image.open(BytesIO(data)).format == "JPEG"


@pytest.mark.parametrize("data,code", [(b"", 413), (b"x" * (MAX_BYTES + 1), 413), (b"<html>", 422)], ids=["empty", "oversized", "invalid-format"])
def test_archivo_invalido(data, code):
    with pytest.raises(HTTPException) as error:
        validar_archivo(data)
    assert error.value.status_code == code
