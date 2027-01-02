"""Reject unsupported decoders before opening user-controlled images."""
from io import BytesIO
from unittest.mock import patch

import pytest
from fastapi import HTTPException
from PIL import Image, TiffImagePlugin

from services.avatar_service import optimizar_avatar
from services.comprobante_expensa_service import validar_archivo
from services.foto_producto_service import optimizar_foto


@pytest.mark.parametrize("handler", [optimizar_avatar, validar_archivo, optimizar_foto])
def test_tiff_decoder_never_reached(handler):
    buffer = BytesIO()
    Image.new("RGB", (16, 16), "white").save(buffer, "TIFF")
    with patch.object(TiffImagePlugin.TiffImageFile, "_open", side_effect=AssertionError("TIFF decoder invoked")) as tiff:
        with pytest.raises(HTTPException) as error:
            handler(buffer.getvalue())
        assert error.value.status_code == 422
        tiff.assert_not_called()


@pytest.mark.parametrize("format", ["JPEG", "PNG", "WEBP"])
def test_allowed_image_formats_keep_working(format):
    buffer = BytesIO()
    Image.new("RGB", (100, 100), "white").save(buffer, format)
    original = buffer.getvalue()

    with Image.open(BytesIO(optimizar_avatar(original))) as avatar:
        assert avatar.format == "WEBP"
        assert avatar.size == (256, 256)

    with Image.open(BytesIO(optimizar_foto(original))) as photo:
        assert photo.format == "WEBP"

    if format in ("JPEG", "PNG"):
        data, mime = validar_archivo(original)
        assert mime == "image/jpeg"
        with Image.open(BytesIO(data)) as receipt:
            assert receipt.format == "JPEG"
    else:
        with pytest.raises(HTTPException) as error:
            validar_archivo(original)
        assert error.value.status_code == 422
