export function mesArgentina(ahora:Date=new Date()):string {
  const partes = new Intl.DateTimeFormat("es-AR", {
    timeZone:"America/Argentina/Buenos_Aires", year:"numeric", month:"2-digit"
  }).formatToParts(ahora);
  return `${partes.find(p=>p.type==="year")?.value}-${partes.find(p=>p.type==="month")?.value}`;
}
export function mesValido(mes:string|null):mes is string {
  return mes!==null && /^20\d{2}-(0[1-9]|1[0-2])$/.test(mes);
}
export function porcentajeSobreTotal(parte:number,total:number):string|null {
  return total>0?(100*parte/total).toLocaleString("es-AR",{minimumFractionDigits:1,maximumFractionDigits:1})+"%":null;
}
