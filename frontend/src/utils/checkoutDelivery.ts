type Quote = {disponible:boolean; zona_id:number|null; costo:string; zona:string|null};

/** The server revalidates this quote when the order is submitted. */
export function deliveryListo(quote:Quote|null, destino:string, zonaConfirmada:number|null, cotizando:boolean) {
  return !cotizando && !!quote?.disponible && Number.isSafeInteger(quote.zona_id) &&
    (quote.zona_id ?? 0)>0 && zonaConfirmada===quote.zona_id && !!destino.trim() &&
    quote.costo.trim()!=="" && Number.isFinite(Number(quote.costo)) && Number(quote.costo)>=0;
}
