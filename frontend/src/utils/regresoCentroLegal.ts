// Navigation only: actual session authorization remains enforced by the API.
export function regresoCentroLegal(token: string | null, state: unknown) {
  if (!token) return { ruta: "/", etiqueta: "Inicio", volver: "Volver al inicio" };
  if (typeof state === "object" && state !== null && "returnToProfile" in state && state.returnToProfile === true) {
    return { ruta: "/perfil", etiqueta: "Mi perfil", volver: "Volver a mi perfil" };
  }
  return { ruta: "/app", etiqueta: "Mi cuenta", volver: "Volver a mi cuenta" };
}
