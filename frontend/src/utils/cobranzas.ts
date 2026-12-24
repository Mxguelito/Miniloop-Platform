/** Normalizes an Argentine decimal input; no auto-selected rates. */
export function porcentajeValido(valor:string):string|null {
  const normalizado=valor.trim().replace(",",".");
  if(!/^\d{1,3}(\.\d{1,2})?$/.test(normalizado))return null;
  const numero=Number(normalizado);
  return numero>0&&numero<=100?normalizado:null;
}
export function ejemploRecargo(valor:string){
  const tasa=porcentajeValido(valor);
  // An explicitly fictional base of $10,000. Two decimal places in percent
  // mean that percentage points times 100 are whole pesos on this base.
  const recargo=tasa===null?null:Math.round(Number(tasa)*100);
  return recargo===null?null:{base:10000,recargo,total:10000+recargo};
}
export const nombrePeriodo=(mes:number,anio:number)=>
  new Intl.DateTimeFormat("es-AR",{month:"long",year:"numeric",timeZone:"UTC"}).format(new Date(Date.UTC(anio,mes-1,1)));
