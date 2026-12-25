import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ShoppingCart, Receipt, Search, RefreshCw, Package, ArrowRight, CheckCircle2 } from "lucide-react";
import PageContainer from "../../components/ui/PageContainer";
import CommerceWorkspaceHeader from "../../components/commerce/CommerceWorkspaceHeader";
import { hoyComercial as hoy } from "../../utils/fechasComercio";
import Button from "../../components/ui/Button";
import LoadingState from "../../components/ui/LoadingState";
import { listarProductos, type Producto } from "../../services/api/commerce";
import { listarVentas, crearVenta, anularVenta, type ResumenVentas, type MedioPago, type VentaCreate } from "../../services/api/ventas-presenciales";
import "../../styles/components/ventas-presenciales.css";

const medios: Record<MedioPago,string> = {EFECTIVO:"Efectivo",TRANSFERENCIA:"Transferencia",TARJETA:"Tarjeta",OTRO:"Otro"};
const dinero=(v:string|number)=>Number(v).toLocaleString("es-AR",{style:"currency",currency:"ARS"});
const centavos=(v:number|string)=>Math.round(Number(v)*100);
export default function VentasPresencialesPage(){
 const {id}=useParams();return <Ventas key={id} id={Number(id)}/>;
}
function Ventas({id}:{id:number}){
 const [productos,setProductos]=useState<Producto[]>([]);
 const [resumen,setResumen]=useState<ResumenVentas|null>(null);
 const [fecha,setFecha]=useState(hoy);
 const [busqueda,setBusqueda]=useState("");
 const [carrito,setCarrito]=useState<Record<number,number>>({});
 const [medio,setMedio]=useState<MedioPago>("EFECTIVO");
 const [cargando,setCargando]=useState(true);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState("");
 const [aviso,setAviso]=useState("");
 const [version,setVersion]=useState(0);
 const intento=useRef<VentaCreate|null>(null);
 const [pendiente,setPendiente]=useState(false);
 const [vista,setVista]=useState<"venta"|"historial">("venta");
 useEffect(()=>{
  const ctrl=new AbortController();setCargando(true);setError("");setResumen(null);
  Promise.all([listarVentas(id,fecha,ctrl.signal),listarProductos(id)]).then(([r,p])=>{
   if(ctrl.signal.aborted)return;setResumen(r);setProductos(p.filter(x=>x.estado==="ACTIVO"));
  }).catch(e=>{if(!ctrl.signal.aborted)setError(e instanceof Error?e.message:"No pudimos cargar las ventas.")}).finally(()=>{if(!ctrl.signal.aborted)setCargando(false)});
  return()=>ctrl.abort();
 },[id,fecha,version]);
 const items=productos.filter(p=>carrito[p.id]>0);
 const carritoInvalido=Object.entries(carrito).some(([id,cantidad])=>cantidad>0&&!productos.some(p=>p.id===Number(id)&&p.stock>=cantidad));
 const unidades=items.reduce((s,p)=>s+carrito[p.id],0);
 const total=items.reduce((s,p)=>s+centavos(p.precio)*carrito[p.id],0);
 const visibles=productos.filter(p=>p.nombre.toLocaleLowerCase("es-AR").includes(busqueda.trim().toLocaleLowerCase("es-AR")));
 const cambiar=(p:Producto,n:number)=>setCarrito(c=>({...c,[p.id]:Math.max(0,Math.min(p.stock,n))}));
 async function cobrar(){
  if(busy||cargando||(!intento.current&&(!items.length||carritoInvalido||!resumen)))return;
  if(!intento.current){
   if(!window.confirm(`¿Confirmás que recibiste ${dinero(total/100)} por esta venta presencial? No se ejecuta ningún cobro electrónico.`))return;
   intento.current={operacion_id:crypto.randomUUID(),medio_pago:medio,total_confirmado:(total/100).toFixed(2),items:items.map(p=>({producto_id:p.id,cantidad:carrito[p.id],precio_unitario:(centavos(p.precio)/100).toFixed(2)}))};
  }
  setBusy(true);setPendiente(true);setError("");setAviso("");
  try{const v=await crearVenta(id,intento.current);intento.current=null;setPendiente(false);setCarrito({});setAviso(`Venta #${v.id} registrada por ${dinero(v.total)}.`);setVista("historial");setFecha(hoy());setVersion(n=>n+1)}
  catch(e){setError(e instanceof Error?e.message:"No pudimos confirmar la venta. Reintentá la misma operación.")}
  finally{setBusy(false)}
 }
 async function anular(ventaId:number){
  const motivo=window.prompt("Motivo de la anulación (mínimo 5 caracteres). Solo si fue un registro erróneo o ya devolviste el pago y recuperaste los productos.");
  if(!motivo||motivo.trim().length<5)return;
  if(!window.confirm("¿Confirmás que corresponde restituir el stock y anular el registro completo? No se realizará una devolución electrónica."))return;
  setBusy(true);setError("");setAviso("");
  try{await anularVenta(id,ventaId,motivo);setAviso("Venta anulada. Se restauró el stock.");setVersion(n=>n+1)}
  catch(e){setError(e instanceof Error?e.message:"No pudimos anular la venta.")}finally{setBusy(false)}
 }
 return <PageContainer className="merchant-workspace"><section className="ventas-panel merchant-console">
   <CommerceWorkspaceHeader id={id} title="Ventas presenciales" description="Registrá compras y cobros recibidos en el local." icon={<ShoppingCart size={28}/>} action={<button className="commerce-action commerce-action--outline" disabled={busy||pendiente||cargando} onClick={()=>setVersion(n=>n+1)}><RefreshCw size={17}/> Actualizar</button>}/>
   <div className="commerce-workspace-tabs" aria-label="Área de ventas"><button aria-pressed={vista==="venta"} disabled={pendiente} onClick={()=>setVista("venta")}><ShoppingCart size={17}/> Nueva venta</button><button aria-pressed={vista==="historial"} disabled={pendiente} onClick={()=>setVista("historial")}><Receipt size={17}/> Historial</button></div>
   {error&&<p role="alert" className="ventas-error">{error}</p>}{aviso&&<p role="status" className="merchant-console-success"><CheckCircle2 size={18}/> {aviso}</p>}
   {cargando&&<LoadingState message="Cargando actividad del comercio…"/>}
   {!resumen&&!cargando&&!pendiente&&<section className="ventas-card"><h2>No pudimos consultar las ventas</h2><button className="commerce-action" onClick={()=>setVersion(n=>n+1)}>Reintentar</button></section>}
   {resumen&&!cargando&&<>
   {vista==="historial"&&<section className="ventas-card"><div className="ventas-nav"><h2>Resumen de ventas</h2><label className="ventas-date">Fecha<input aria-label="Fecha del historial" type="date" max={hoy()} value={fecha} disabled={busy||pendiente} onChange={e=>{if(e.target.value)setFecha(e.target.value)}}/></label></div>
   <div className="ventas-metrics"><div><span>Cobros registrados</span><strong>{dinero(resumen.total_cobrado)}</strong></div><div><span>Ventas válidas</span><strong>{resumen.cantidad}</strong></div></div>
   <div className="ventas-medios">{Object.entries(resumen.por_medio).map(([k,v])=><span key={k}>{medios[k as MedioPago]||k}: <b>{dinero(v)}</b></span>)}</div>
   <small>Registro interno; no es facturación fiscal ni confirma una operación bancaria.</small></section>}
   {vista==="venta"&&<section className="ventas-card"><div className="ventas-nav"><h2>Seleccioná productos</h2><span className="commerce-status">{unidades} {unidades===1?"unidad":"unidades"}</span></div>
   <label className="ventas-search"><Search size={18}/><input placeholder="Buscar producto" aria-label="Buscar producto" value={busqueda} onChange={e=>setBusqueda(e.target.value)}/></label>
   <div className="ventas-productos">{visibles.map(p=><div className="ventas-fila" key={p.id}><div><strong>{p.nombre}</strong><small>{dinero(p.precio)} · {p.stock===0?"Agotado":`Stock ${p.stock}`}</small></div><div className="ventas-cantidad"><Button variant="secondary" aria-label={`Quitar una unidad de ${p.nombre}`} disabled={busy||pendiente||!carrito[p.id]} onClick={()=>cambiar(p,(carrito[p.id]||0)-1)}>−</Button><span>{carrito[p.id]||0}</span><Button aria-label={`Agregar una unidad de ${p.nombre}`} disabled={busy||pendiente||(carrito[p.id]||0)>=p.stock} onClick={()=>cambiar(p,(carrito[p.id]||0)+1)}>+</Button></div></div>)}
   {!visibles.length&&<div className="commerce-workspace-empty"><Package size={30}/><h3>{productos.length?"No encontramos coincidencias":"Todavía no tenés productos activos"}</h3>{productos.length?<button className="commerce-action commerce-action--outline" onClick={()=>setBusqueda("")}>Limpiar búsqueda</button>:<Link className="commerce-action" to={`/mis-comercios/${id}/productos`}>Administrar productos <ArrowRight size={16}/></Link>}</div>}</div>
   </section>}
   {vista==="historial"&&<section className="ventas-card"><h2>Historial de ventas</h2>{!resumen.ventas.length&&<div className="commerce-workspace-empty"><Receipt size={29}/><p>No hay ventas registradas en esta fecha.</p></div>}
   {resumen.ventas.map(v=><article className="ventas-registro" key={v.id}><div className="ventas-nav"><strong><Receipt size={16}/> Venta #{v.id}</strong><strong>{dinero(v.total)}</strong></div><span className="commerce-status" data-tone={v.anulado_en?"warning":"success"}>{v.anulado_en?"Anulada":medios[v.medio_pago]}</span><small>{v.items.map(i=>`${i.cantidad} × ${i.nombre} (${dinero(i.precio_unitario)})`).join(" · ")}</small>{v.anulado_en?<small>{v.motivo_anulacion}</small>:v.fecha===hoy()&&<Button variant="secondary" disabled={busy||pendiente} onClick={()=>void anular(v.id)}>Anular registro</Button>}</article>)}</section>}
   </>}
   {vista==="venta"&&(resumen||pendiente)&&<section className="ventas-card venta-cobro"><h2>Detalle de la venta</h2>
   {items.length>0?<div className="ventas-productos venta-seleccion">{items.map(p=><div key={p.id} className="ventas-fila"><div><strong>{p.nombre}</strong><small>{carrito[p.id]} × {dinero(p.precio)}</small></div><strong>{dinero(centavos(p.precio)*carrito[p.id]/100)}</strong></div>)}</div>:<p>Agregá productos para comenzar.</p>}
   {carritoInvalido&&!pendiente&&<p role="alert" className="ventas-error">El inventario cambió. Vaciá la selección y revisá las cantidades antes de cobrar.</p>}
   <button className="commerce-action commerce-action--outline" disabled={busy||pendiente||!Object.values(carrito).some(n=>n>0)} onClick={()=>setCarrito({})}>Vaciar selección</button>
   <label>Medio de pago<select value={medio} disabled={busy||pendiente} onChange={e=>setMedio(e.target.value as MedioPago)}>{Object.entries(medios).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
   <div className="venta-total"><span>Total de la venta</span><strong className="ventas-total">{dinero(pendiente&&intento.current?intento.current.total_confirmado:total/100)}</strong></div>
   <small>Confirmá solo dinero efectivamente recibido. Esta acción no realiza un cobro electrónico.</small>
   <Button disabled={busy||cargando||(!pendiente&&(!items.length||carritoInvalido||!resumen))} onClick={()=>void cobrar()}>{busy?"Registrando…":pendiente?"Reintentar misma venta":"Confirmar venta cobrada"}</Button>
   {pendiente&&<><small>Si hubo un error de conexión, reintentá con el mismo identificador para evitar duplicados. Antes de descartar, revisá el historial.</small><Button variant="secondary" disabled={busy} onClick={()=>{if(window.confirm("¿Descartar el intento y revisar el historial antes de registrar otra venta?")){intento.current=null;setPendiente(false);setCarrito({});setFecha(hoy());setVista("historial");setVersion(n=>n+1)}}}>Descartar y actualizar historial</Button></>}
   </section>}
 </section></PageContainer>;
}
