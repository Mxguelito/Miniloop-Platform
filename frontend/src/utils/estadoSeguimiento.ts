/** The indicator describes polling, never a live GPS connection or a confirmed delivery. */
export function estadoSeguimiento(activo: boolean, interrumpido: boolean, actualizando: boolean) {
  if (actualizando) return { tono: "consultando", texto: "Actualizando…" } as const;
  if (interrumpido) return { tono: "interrumpido", texto: "Sin actualizar" } as const;
  if (activo) return { tono: "automatico", texto: "Actualización automática" } as const;
  return { tono: "finalizado", texto: "Última actualización" } as const;
}

export function horaSeguimiento(fecha: Date) {
  return fecha.toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
}
