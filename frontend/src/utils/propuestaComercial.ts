export const PRECIO_PRIMER_CONSORCIO = 320000;
export const PRESENTACION_PRIMER_CONSORCIO = "MiniLoop Consorcios organiza la gestión comunitaria, centraliza expensas y comprobantes y facilita la comunicación con los propietarios. La inversión propuesta es de $320.000 argentinos mensuales por consorcio. Antes de contratar definiremos el número de unidades, las funciones incluidas, el soporte y las condiciones del servicio. Podemos realizar una demostración con datos ficticios. MiniLoop no recibe ni custodia fondos de expensas.";

export function unidadesPropuesta(valor: string): number | null {
  if (!/^[0-9]{1,5}$/.test(valor)) return null;
  const unidades = Number(valor);
  return Number.isSafeInteger(unidades) && unidades >= 1 && unidades <= 10000 ? unidades : null;
}

export function costoPorUnidad(valor: string): number | null {
  const unidades = unidadesPropuesta(valor);
  return unidades === null ? null : PRECIO_PRIMER_CONSORCIO / unidades;
}

export function textoPropuesta(): string {
  return [
    "MINILOOP CONSORCIOS — PRESENTACIÓN COMERCIAL",
    "Propuesta de referencia. No constituye oferta vinculante, contrato, factura ni solicitud de pago.",
    "",
    PRESENTACION_PRIMER_CONSORCIO,
    "",
    "Precio de referencia: ARS 320.000 mensuales por consorcio desde el primer mes.",
    "Prestador previsto: persona humana bajo la denominación MiniLoop. Identificación fiscal y condiciones definitivas pendientes de completar.",
    "Alcance, impuestos aplicables, soporte, fecha de inicio, facturación, vigencia y baja deberán formalizarse antes de contratar.",
    "No incluye Market, Delivery ni custodia de fondos de expensas.",
    "Contacto comercial: somosminiloop@gmail.com",
  ].join("\n");
}
