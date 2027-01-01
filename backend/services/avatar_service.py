from io import BytesIO

from fastapi import HTTPException
from PIL import Image, ImageOps, UnidentifiedImageError

MAX_BYTES = 5 * 1024 * 1024

def optimizar_avatar(data: bytes) -> bytes:
    if len(data) > MAX_BYTES:
        raise HTTPException(413, "La imagen supera los 5 MB.")
    try:
        with Image.open(BytesIO(data), formats=("JPEG", "PNG", "WEBP")) as image:
            if image.format not in {"JPEG", "PNG", "WEBP"} or image.width * image.height > 16_000_000:
                raise ValueError("Formato o dimensiones inválidos")
            image = ImageOps.fit(ImageOps.exif_transpose(image).convert("RGB"), (256, 256))
            output = BytesIO()
            image.save(output, "WEBP", quality=85)
            return output.getvalue()
    except (UnidentifiedImageError, OSError, ValueError, Image.DecompressionBombError):
        raise HTTPException(422, "Seleccioná una imagen JPG, PNG o WebP válida.") from None
