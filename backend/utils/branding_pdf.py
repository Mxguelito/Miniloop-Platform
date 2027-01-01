"""Shared AURALOVI logo for generated documents."""
from pathlib import Path
from reportlab.platypus import Image

LOGO_PATH = Path(__file__).resolve().parents[1] / "assets" / "branding" / "auralovi-horizontal-black.png"
LOGO_ASPECT = 2950 / 650


def brand_image(width: float = 150) -> Image:
    image = Image(str(LOGO_PATH), width=width, height=width / LOGO_ASPECT)
    image.hAlign = "CENTER"
    image.spaceAfter = 10
    return image
