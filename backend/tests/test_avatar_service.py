from io import BytesIO
import pytest
from PIL import Image
from fastapi import HTTPException
from services.avatar_service import optimizar_avatar, MAX_BYTES

def test_avatar_webp():
    buffer = BytesIO()
    Image.new("RGB", (400, 300)).save(buffer, "PNG")
    with Image.open(BytesIO(optimizar_avatar(buffer.getvalue()))) as image:
        assert image.format == "WEBP"
        assert image.size == (256, 256)

@pytest.mark.parametrize("data,code", [(b"invalid", 422), (b"x" * (MAX_BYTES + 1), 413)], ids=["invalid-format", "oversized"])
def test_avatar_invalido(data, code):
    with pytest.raises(HTTPException) as error:
        optimizar_avatar(data)
    assert error.value.status_code == code
