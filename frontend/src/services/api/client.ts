export const API_URL =
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

export function obtenerMensajeError(
  data: unknown,
  mensajePorDefecto: string
): string {
  if (
    typeof data === "object" &&
    data !== null &&
    "detail" in data
  ) {
    const detail = (data as { detail?: unknown }).detail;

    if (typeof detail === "string") {
      return detail;
    }

    if (Array.isArray(detail)) {
      return detail
        .map((item) => {
          if (
            typeof item === "object" &&
            item !== null &&
            "msg" in item &&
            typeof item.msg === "string"
          ) {
            return item.msg;
          }

          return "Error de validación";
        })
        .join(". ");
    }
  }

  return mensajePorDefecto;
}
