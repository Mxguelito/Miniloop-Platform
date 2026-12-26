"""A synthetic, non-binding document for validating the acceptance mechanism."""
from hashlib import sha256


VERSION = "demo-1"
TITULO = "Simulación de aceptación — MiniLoop Consorcios"
TEXTO = (
    "DOCUMENTO FICTICIO — No constituye un contrato comercial.\n\n"
    "1. Objeto de la prueba. Verificar que MiniLoop puede mostrar y registrar "
    "la aceptación de una versión exacta de un documento de demostración.\n\n"
    "2. Alcance. Usar exclusivamente un consorcio y una cuenta ficticios. "
    "Esta prueba no habilita planes, servicios, suscripciones, pagos ni cargos.\n\n"
    "3. Evidencia. Se registran identificadores técnicos, versión, texto, "
    "huella del documento y fecha del servidor. La función no verifica "
    "representación legal ni genera una firma digital.\n\n"
    "4. Confirmación. Al confirmar, únicamente registro mi aceptación de esta "
    "simulación. Las condiciones comerciales y la documentación definitiva "
    "deberán aprobarse por separado antes de contratar."
)


def huella(texto: str) -> str:
    return sha256(texto.encode("utf-8")).hexdigest()


def documento_actual() -> dict[str, str]:
    return {"version": VERSION, "titulo": TITULO, "texto": TEXTO, "sha256": huella(TEXTO)}
