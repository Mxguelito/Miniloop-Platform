// Argentine decimal input: a period with three digits is a thousands separator,
// a comma is the decimal separator. A plain period with one/two decimals is
// also accepted for pasted machine-formatted values.
export function normalizarPrecioARS(texto:string):string|null {
  const s=texto.trim().replace(/^\$\s*/,"");
  let canon:string;
  if (/^[1-9]\d{0,2}(\.\d{3})+(,\d{1,2})?$/.test(s)) canon=s.replaceAll(".","").replace(",",".");
  else if (/^\d+(?:[,.]\d{1,2})?$/.test(s)) canon=s.replace(",",".");
  else return null;
  const [entero,decimal=""]=canon.split(".");
  const unidades=entero.replace(/^0+(?=\d)/,"");
  if(unidades.length>8) return null;
  const centavos=decimal.padEnd(2,"0");
  if(Number(unidades)===0&&centavos==="00")return null;
  return unidades+"."+centavos;
}
export const precioVisible=(v:string|number)=>Number(v).toLocaleString("es-AR",{style:"currency",currency:"ARS"});

export function precioGuardadoCoincide(guardado:string|number, esperado:string):boolean {
  const importe=Number(guardado);
  return Number.isFinite(importe)&&importe.toFixed(2)===esperado;
}
