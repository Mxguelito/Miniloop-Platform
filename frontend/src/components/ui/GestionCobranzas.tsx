import { useState } from "react";
import { aplicarRecargos, fijarVencimiento, vistaRecargos, type DatosRecargo, type UnidadCuenta, type VistaRecargo } from "../../services/api/cuentas-corrientes";
const money=(n:string)=>Number(n).toLocaleString("es-AR",{style:"currency",currency:"ARS"});

export default function GestionCobranzas({id,unidades,onCambio}:{id:number;unidades:UnidadCuenta[];onCambio:()=>void}){
 const ahora=new Date();
 const [mes,setMes]=useState(ahora.getMonth()+1);
 const [anio,setAnio]=useState(ahora.getFullYear());
 const [fecha,setFecha]=useState("");
 const [tipo,setTipo]=useState<"INTERES"|"MULTA">("INTERES");
 const [porcentaje,setPorcentaje]=useState("");
 const [motivo,setMotivo]=useState("");
 const [seleccion,setSeleccion]=useState<number[]>([]);
 const [previa,setPrevia]=useState<{datos:DatosRecargo;resultado:VistaRecargo}|null>(null);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState("");
 const [aviso,setAviso]=useState("");
 const vencidas=unidades.filter(u=>Number(u.capital_vencido)>0);
 const operar=async(fn:()=>Promise<void>)=>{setBusy(true);setError("");setAviso("");try{await fn()}catch(e){setError(e instanceof Error?e.message:"No se pudo completar.")}finally{setBusy(false)}};
 return <section className="cuentas-panel cuentas-gestion">
 <h2>Gestión de cobranzas</h2>
 {error&&<p role="alert" className="communications-hub__error">{error}</p>}{aviso&&<p role="status">{aviso}</p>}
 <details><summary>Asignar vencimiento por período</summary>
 <form onSubmit={e=>{e.preventDefault();if(!window.confirm("¿Asignar esta fecha a expensas pendientes sin vencimiento del período indicado?"))return;void operar(async()=>{const r=await fijarVencimiento(id,{mes,anio,fecha});setAviso(`${r.actualizadas} expensas actualizadas.`);setPrevia(null);onCambio()})}}>
 <p>Solo completa fechas faltantes; no modifica vencimientos registrados ni expensas pagadas.</p>
 <div className="cuentas-form-row"><label>Mes<input type="number" min="1" max="12" required value={mes} onChange={e=>setMes(Number(e.target.value))}/></label><label>Año<input type="number" min="2000" max="2100" required value={anio} onChange={e=>setAnio(Number(e.target.value))}/></label><label>Vencimiento<input type="date" required value={fecha} onChange={e=>setFecha(e.target.value)}/></label></div>
 <button className="communications-hub__back" disabled={busy}>Asignar fecha</button></form></details>
 <details><summary>Aplicar interés o multa</summary>
 <form onSubmit={e=>{e.preventDefault();setPrevia(null);void operar(async()=>{const datos={unidades:seleccion,tipo,porcentaje,motivo};setPrevia({datos,resultado:await vistaRecargos(id,datos)})})}}>
 <p>Se calcula sobre capital vencido no pagado. Un recargo de cada tipo por expensa y mes de aplicación; no se capitalizan intereses. Usá condiciones y fundamentos autorizados.</p>
 <div className="cuentas-form-row"><label>Tipo<select value={tipo} onChange={e=>{setTipo(e.target.value as "INTERES"|"MULTA");setPrevia(null)}}><option value="INTERES">Interés</option><option value="MULTA">Multa porcentual</option></select></label><label>Porcentaje (%)<input type="number" min="0.01" max="100" step="0.01" required value={porcentaje} onChange={e=>{setPorcentaje(e.target.value);setPrevia(null)}}/></label></div>
 <label>Motivo y fundamento<input required minLength={5} maxLength={500} value={motivo} onChange={e=>{setMotivo(e.target.value);setPrevia(null)}}/></label>
 <div className="cuentas-select-list"><label><input type="checkbox" checked={vencidas.length>0&&vencidas.every(u=>seleccion.includes(u.unidad_id))} onChange={e=>{setSeleccion(e.target.checked?vencidas.map(u=>u.unidad_id):[]);setPrevia(null)}}/> Seleccionar todas las unidades vencidas</label>
 {vencidas.map(u=><label key={u.unidad_id}><input type="checkbox" checked={seleccion.includes(u.unidad_id)} onChange={e=>{setSeleccion(xs=>e.target.checked?[...xs,u.unidad_id]:xs.filter(x=>x!==u.unidad_id));setPrevia(null)}}/> Unidad {u.identificador} · {money(u.capital_vencido)}</label>)}
 {!vencidas.length&&<p>No hay capital vencido registrado.</p>}</div>
 <button className="communications-hub__back" disabled={busy||!seleccion.length}>Calcular recargos</button></form>
 {previa&&<div className="cuentas-preview"><strong>{previa.resultado.cantidad} recargos · {money(previa.resultado.total)}</strong><small>Período de aplicación {previa.resultado.periodo}. {previa.resultado.omitidas_por_recargo} ya registrados.</small>
 <button className="communications-hub__back" disabled={busy||previa.resultado.cantidad===0} onClick={()=>{if(!window.confirm("¿Confirmar los recargos calculados? No se registrará dinero recibido."))return;void operar(async()=>{const r=await aplicarRecargos(id,{...previa.datos,total_confirmado:previa.resultado.total});setAviso(`Se registraron ${r.cantidad} recargos por ${money(r.total)}.`);setPrevia(null);onCambio()})}}>Confirmar aplicación</button></div>}
 </details></section>
}
