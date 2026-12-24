import { useEffect, useRef, useState } from "react";
import { CalendarDays, Percent, ChevronRight, CheckCircle2, Info, ArrowLeft } from "lucide-react";
import { aplicarRecargos, fijarVencimiento, vistaRecargos, obtenerPeriodosSinVencimiento, type DatosRecargo, type UnidadCuenta, type VistaRecargo, type PeriodosSinVencimiento } from "../../services/api/cuentas-corrientes";
import { porcentajeValido, ejemploRecargo, nombrePeriodo } from "../../utils/cobranzas";
const money=(n:string|number)=>Number(n).toLocaleString("es-AR",{style:"currency",currency:"ARS"});
const fechaVisible=(s:string)=>s.split("-").reverse().join("/");

export default function GestionCobranzas({id,unidades,onCambio,onBusy,disabled}:{id:number;unidades:UnidadCuenta[];onCambio:()=>void;onBusy:(busy:boolean)=>void;disabled:boolean}){
 const [modo,setModo]=useState<"vencimientos"|"recargo"|null>(null);
 const [periodos,setPeriodos]=useState<PeriodosSinVencimiento|null>(null);
 const [errorPeriodos,setErrorPeriodos]=useState("");
 const [revision,setRevision]=useState(0);
 const [periodo,setPeriodo]=useState("");
 const [fecha,setFecha]=useState("");
 const [tipo,setTipo]=useState<"INTERES"|"MULTA">("INTERES");
 const [porcentaje,setPorcentaje]=useState("");
 const [motivo,setMotivo]=useState("");
 const [seleccion,setSeleccion]=useState<number[]>([]);
 const [previa,setPrevia]=useState<{datos:DatosRecargo;resultado:VistaRecargo}|null>(null);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState("");
 const [aviso,setAviso]=useState("");
 const bloqueo=useRef(false);
 const revisionPrevia=useRef<HTMLDivElement>(null);
 const vencidas=unidades.filter(u=>Number(u.capital_vencido)>0);
 const seleccionVisible=seleccion.filter(id=>vencidas.some(u=>u.unidad_id===id));
 const tasa=porcentajeValido(porcentaje), ejemplo=ejemploRecargo(porcentaje);
 const elegido=periodos?.periodos.find(p=>`${p.anio}-${String(p.mes).padStart(2,"0")}`===periodo);
 const sinFecha=periodos?.periodos.reduce((a,p)=>a+p.cantidad,0)??0;
 useEffect(()=>{
   const ctrl=new AbortController();
   setPeriodos(null);setErrorPeriodos("");
   obtenerPeriodosSinVencimiento(id,ctrl.signal).then(r=>{if(!ctrl.signal.aborted){setPeriodos(r);setPeriodo(prev=>r.periodos.some(p=>`${p.anio}-${String(p.mes).padStart(2,"0")}`===prev)?prev:"");}}).catch(e=>{if(!ctrl.signal.aborted)setErrorPeriodos(e instanceof Error?e.message:"No pudimos consultar los períodos.");});
   return()=>ctrl.abort();
 },[id,revision,unidades]);
 useEffect(()=>{setPrevia(null);},[unidades]);
 useEffect(()=>{if(previa)revisionPrevia.current?.scrollIntoView({behavior:"smooth",block:"nearest"});},[previa]);
 const operar=async(fn:()=>Promise<void>)=>{if(disabled||bloqueo.current)return;bloqueo.current=true;onBusy(true);setBusy(true);setError("");setAviso("");try{await fn()}catch(e){setError(e instanceof Error?e.message:"No se pudo completar.")}finally{bloqueo.current=false;setBusy(false);onBusy(false)}};
 function abrir(m:"vencimientos"|"recargo"){setModo(m);setPrevia(null);setError("");setAviso("");}
 const ocupado=busy||disabled;
 return <section className="cuentas-panel cuentas-gestion" aria-label="Cobranza guiada">
  <div className="cuentas-panel-heading"><h2>¿Qué querés hacer?</h2></div>
  <div className="cuentas-action-grid">
    <button type="button" className="cuentas-action" aria-pressed={modo==="vencimientos"} disabled={ocupado} onClick={()=>abrir("vencimientos")}><span className="cuentas-unit-icon"><CalendarDays size={21}/></span><span><strong>Fijar fecha de pago</strong><small>{periodos?`${sinFecha} expensas pendientes sin fecha`:"Elegí cuándo vencen las expensas"}</small></span><ChevronRight size={18}/></button>
    <button type="button" className="cuentas-action" aria-pressed={modo==="recargo"} disabled={ocupado} onClick={()=>abrir("recargo")}><span className="cuentas-unit-icon"><Percent size={21}/></span><span><strong>Agregar interés o multa</strong><small>{vencidas.length} {vencidas.length===1?"unidad con expensas vencidas":"unidades con expensas vencidas"}</small></span><ChevronRight size={18}/></button>
  </div>
  {error&&<p role="alert" className="communications-hub__error">{error}</p>}
  {aviso&&<p role="status" className="cuentas-success"><CheckCircle2 size={18}/>{aviso}</p>}
  {modo&&<div className="cuentas-workflow">
   <button type="button" className="cuentas-text-button" disabled={ocupado} onClick={()=>{setModo(null);setPrevia(null);setError("");}}><ArrowLeft size={16}/> Cerrar acción</button>
   {modo==="vencimientos"?<>
     <h3>Fijá el último día para pagar</h3>
     <p>Primero elegí el mes de las expensas y después la fecha límite. Solo se completan fechas faltantes de expensas pendientes.</p>
     {errorPeriodos?<div role="alert">{errorPeriodos} <button type="button" className="cuentas-text-button" onClick={()=>setRevision(x=>x+1)}>Reintentar</button></div>:!periodos?<p role="status">Buscando expensas sin fecha…</p>:<>
       {periodos.sin_periodo>0&&<p className="cuentas-hint"><Info size={17}/> {periodos.sin_periodo} expensas pendientes no tienen un mes válido. Revisalas desde Expensas.</p>}
       {!periodos.periodos.length?<div className="cuentas-hint"><CheckCircle2 size={20}/><div><strong>No hay fechas pendientes de asignar</strong><p>Cuando existan expensas pendientes sin fecha, vas a poder elegirlas acá.</p></div></div>:<form onSubmit={e=>{e.preventDefault();if(!elegido||!fecha||fecha<periodo+"-01")return;if(!window.confirm(`¿Fijar el ${fechaVisible(fecha)} como fecha límite de las expensas pendientes sin fecha de ${nombrePeriodo(elegido.mes,elegido.anio)}?`))return;void operar(async()=>{const r=await fijarVencimiento(id,{mes:elegido.mes,anio:elegido.anio,fecha});setAviso(`${r.actualizadas} expensas recibieron la fecha de pago. No se registró ningún cobro.`);setFecha("");setPrevia(null);setRevision(x=>x+1);onCambio()})}}>
         <fieldset className="cuentas-fieldset" disabled={ocupado}>
           <label>1. ¿De qué mes son las expensas?<select required value={periodo} onChange={e=>{setPeriodo(e.target.value);setFecha("");}}><option value="">Elegí un mes</option>{periodos.periodos.map(p=><option key={`${p.anio}-${p.mes}`} value={`${p.anio}-${String(p.mes).padStart(2,"0")}`}>{nombrePeriodo(p.mes,p.anio)} · {p.cantidad} sin fecha</option>)}</select></label>
           <label>2. ¿Hasta qué día pueden pagar?<input type="date" required min={periodo?periodo+"-01":undefined} value={fecha} disabled={!elegido} onChange={e=>setFecha(e.target.value)}/></label>
           {elegido&&fecha&&<div className="cuentas-hint"><Info size={18}/><div>Si siguen impagas después del {fechaVisible(fecha)}, se considerarán vencidas. No se aplica ningún interés automáticamente.</div></div>}
           <button className="cuentas-primary" disabled={ocupado||!elegido||!fecha||fecha<periodo+"-01"}>Guardar fecha de pago</button>
         </fieldset>
       </form>}
     </>}
   </>:<>
     <h3>Agregar un importe por atraso</h3>
     <p>El sistema calcula el porcentaje solo sobre la parte impaga de cada expensa que ya venció. Vos decidís a qué unidades aplicar el recargo.</p>
     {!vencidas.length?<div className="cuentas-hint"><CheckCircle2 size={21}/><div><strong>No hay expensas vencidas con saldo</strong><p>No hay nada a lo que aplicar intereses o multas. Si hay expensas pendientes sin fecha, primero fijá el vencimiento.</p><p>Ejemplo ilustrativo: si una expensa vencida de $10.000 tuviera un recargo autorizado del 5%, se agregarían $500 y quedaría un total de $10.500. No es una tasa recomendada.</p>{sinFecha>0&&<button type="button" className="cuentas-text-button" onClick={()=>abrir("vencimientos")}>Fijar fechas de pago <ChevronRight size={16}/></button>}</div></div>:<>
     <form onSubmit={e=>{e.preventDefault();if(!tasa||!seleccionVisible.length||motivo.trim().length<5)return;setPrevia(null);void operar(async()=>{const datos:DatosRecargo={unidades:seleccionVisible,tipo,porcentaje:tasa,motivo:motivo.trim()};setPrevia({datos,resultado:await vistaRecargos(id,datos)})})}}>
       <fieldset disabled={ocupado} className="cuentas-fieldset">
        <label>1. ¿Qué querés aplicar?<select value={tipo} onChange={e=>{setTipo(e.target.value as "INTERES"|"MULTA");setPrevia(null)}}><option value="INTERES">Interés por atraso</option><option value="MULTA">Multa porcentual</option></select></label>
        <label>2. ¿Cuánto porcentaje?<div className="cuentas-rate"><input type="text" inputMode="decimal" placeholder="Ingresá el porcentaje" maxLength={6} required value={porcentaje} aria-describedby="tasa-ayuda" onChange={e=>{setPorcentaje(e.target.value);setPrevia(null)}}/><span>%</span></div></label>
        <small id="tasa-ayuda">Ingresá entre 0,01 y 100, con hasta 2 decimales. Usá únicamente el porcentaje y fundamento autorizados para tu consorcio.</small>
        {ejemplo&&<div className="cuentas-example"><small>Ejemplo ilustrativo (no es una deuda real)</small><div><span>Expensa impaga</span><b>{money(ejemplo.base)}</b></div><div><span>{tipo==="INTERES"?"Interés":"Multa"} ({tasa}%)</span><b>+ {money(ejemplo.recargo)}</b></div><div className="cuentas-example-total"><span>Nuevo importe</span><b>{money(ejemplo.total)}</b></div></div>}
        {porcentaje&&!tasa&&<small role="alert">Ingresá un porcentaje válido (por ejemplo, con coma decimal).</small>}
        <label>3. ¿Por qué se aplica?<textarea required minLength={5} maxLength={500} rows={2} placeholder="Indicar el fundamento autorizado" value={motivo} onChange={e=>{setMotivo(e.target.value);setPrevia(null)}}/></label>
        <div className="cuentas-selection-title"><strong>4. ¿A qué unidades?</strong><small>{seleccionVisible.length} seleccionadas de {vencidas.length}</small></div>
        <div className="cuentas-select-list"><label className="cuentas-select-all"><input type="checkbox" checked={vencidas.every(u=>seleccionVisible.includes(u.unidad_id))} onChange={e=>{setSeleccion(e.target.checked?vencidas.map(u=>u.unidad_id):[]);setPrevia(null)}}/> Seleccionar todas</label>
        {vencidas.map(u=><label key={u.unidad_id}><input type="checkbox" checked={seleccionVisible.includes(u.unidad_id)} onChange={e=>{setSeleccion(xs=>e.target.checked?[...xs,u.unidad_id]:xs.filter(x=>x!==u.unidad_id));setPrevia(null)}}/><span><strong>Unidad {u.identificador}</strong><small>Expensas vencidas impagas: {money(u.capital_vencido)}</small></span></label>)}</div>
        <button className="cuentas-primary" disabled={ocupado||!tasa||!seleccionVisible.length||motivo.trim().length<5}>{busy?"Consultando…":"Calcular y revisar antes de aplicar"}</button>
        <small>Un recargo de cada tipo por expensa y mes de aplicación. No se calculan intereses sobre otros recargos.</small>
       </fieldset>
     </form>
     {previa&&<div ref={revisionPrevia} className="cuentas-preview" aria-live="polite">
       <h3>5. Revisá el cálculo real</h3>
       <p>{previa.resultado.cantidad} expensas recibirán {previa.datos.tipo==="INTERES"?"interés":"multa"} del {previa.datos.porcentaje}% en {previa.resultado.periodo}.</p>
       {previa.resultado.omitidas_por_recargo>0&&<p>{previa.resultado.omitidas_por_recargo} expensas ya tenían este tipo de recargo en el mes y no se repetirán.</p>}
       <div className="cuentas-preview-list">{previa.resultado.detalle.map(fila=><div key={fila.expensa_id} className="cuentas-preview-item"><div><strong>Unidad {unidades.find(u=>u.unidad_id===fila.unidad_id)?.identificador ?? fila.unidad_id}</strong><small>{fila.mes&&fila.anio?nombrePeriodo(fila.mes,fila.anio):"Sin período"} · Impago {money(fila.base)}</small></div><div><small>Se agrega</small><strong>+ {money(fila.monto)}</strong></div></div>)}</div>
       <div className="cuentas-preview-total"><span>Total a agregar a la deuda</span><strong>{money(previa.resultado.total)}</strong></div>
       {previa.resultado.cantidad===0?<p>No hay recargos nuevos para aplicar.</p>:<p>Esto aumenta la deuda; no registra un pago ni un ingreso recibido.</p>}
       <button className="cuentas-primary" disabled={ocupado||previa.resultado.cantidad===0} onClick={()=>{if(!window.confirm(`¿Agregar ${money(previa.resultado.total)} en recargos a las expensas indicadas? No se registrará un cobro.`))return;void operar(async()=>{try{const r=await aplicarRecargos(id,{...previa.datos,total_confirmado:previa.resultado.total,huella_previa:previa.resultado.huella_previa});setAviso(`Se agregaron ${r.cantidad} recargos por ${money(r.total)}. Ya figuran en las cuentas.`);setPrevia(null);setSeleccion([]);setPorcentaje("");setMotivo("");onCambio()}catch(e){setPrevia(null);throw e}})}}>Confirmar recargos</button>
       <button type="button" className="cuentas-text-button" disabled={ocupado} onClick={()=>setPrevia(null)}>Descartar cálculo</button>
     </div>}
     </>}
   </>}
  </div>}
 </section>
}
