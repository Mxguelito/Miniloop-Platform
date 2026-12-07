export function obtenerRutaConPlan(
  ruta: string,
  plan: string | null
): string {
  if (!plan) {
    return ruta;
  }

  const params = new URLSearchParams({
    plan,
  });

  return `${ruta}?${params.toString()}`;
}