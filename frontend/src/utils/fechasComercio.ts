/** Dates represent Argentina's business calendar, independently of device time zone. */
export function hoyComercial(ahora = new Date()): string {
  const partes = new Intl.DateTimeFormat("en-CA", {timeZone:"America/Argentina/Buenos_Aires",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(ahora);
  return ["year","month","day"].map(tipo=>partes.find(p=>p.type===tipo)?.value).join("-");
}
export function sumarDias(fecha:string,dias:number):string {
  const d=new Date(`${fecha}T00:00:00Z`);d.setUTCDate(d.getUTCDate()+dias);return d.toISOString().slice(0,10);
}
export function periodoComercial(hoy:string,tipo:"hoy"|"semana"|"mes") {
  return {desde:tipo==="hoy"?hoy:tipo==="semana"?sumarDias(hoy,-6):`${hoy.slice(0,7)}-01`,hasta:hoy};
}
export function rangoComercialValido(desde:string,hasta:string,hoy:string):boolean {
  if(!/^\d{4}-\d{2}-\d{2}$/.test(desde)||!/^\d{4}-\d{2}-\d{2}$/.test(hasta))return false;
  const a=Date.parse(desde+"T00:00:00Z"),b=Date.parse(hasta+"T00:00:00Z");
  return Number.isFinite(a)&&Number.isFinite(b)&&new Date(a).toISOString().slice(0,10)===desde&&new Date(b).toISOString().slice(0,10)===hasta&&desde<=hasta&&hasta<=hoy&&(b-a)/86400000<90;
}
