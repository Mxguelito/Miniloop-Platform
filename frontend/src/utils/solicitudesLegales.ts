import type { EstadoSolicitud, TipoSolicitud } from "../services/api/solicitudes-legales";

export const TIPOS_SOLICITUD: Record<TipoSolicitud, string> = {
  ACCESO: "Acceso a datos",
  RECTIFICACION: "Rectificación de datos",
  SUPRESION: "Supresión de datos",
  BAJA: "Baja de suscripción",
  ARREPENTIMIENTO: "Arrepentimiento",
  RECLAMO: "Reclamo",
};

export const ESTADOS_SOLICITUD: Record<EstadoSolicitud, string> = {
  RECIBIDA: "Recibida",
  EN_REVISION: "En revisión",
  CERRADA: "Cerrada",
};

export function siguienteEstado(estado: EstadoSolicitud): EstadoSolicitud | null {
  if (estado === "RECIBIDA") return "EN_REVISION";
  if (estado === "EN_REVISION") return "CERRADA";
  return null;
}

export function validarSolicitudFicticia(contacto: string, detalle: string): boolean {
  const correo = contacto.trim();
  const texto = detalle.trim();
  return correo.length <= 100 && /^[a-zA-Z0-9._+-]+@example\.(com|net|org)$/.test(correo) &&
    texto.length >= 10 && texto.length <= 500 && !/[\u0000-\u0009\u000b-\u001f]/.test(texto);
}
