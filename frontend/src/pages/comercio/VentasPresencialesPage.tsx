import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ShoppingCart, Receipt, Search, RefreshCw } from "lucide-react";
import PageContainer from "../../components/ui/PageContainer";
import Button from "../../components/ui/Button";
import LoadingState from "../../components/ui/LoadingState";
import { listarProductos, type Producto } from "../../services/api/commerce";
import { listarVentas, crearVenta, anularVenta, type ResumenVentas, type MedioPago, type VentaCreate } from "../../services/api/ventas-presenciales";
import "../../styles/components/ventas-presenciales.css";

const medios: Record<MedioPago,string> = {EFECTIVO:"Efectivo",TRANSFERENCIA:"Transferencia",TARJETA:"Tarjeta",OTRO:"Otro"};
const dinero=(v:string|number)=>Number(v).toLocaleString("es-AR",{style:"currency",currency:"ARS"});
const hoy=()=>{
 const partes=new Intl.DateTimeFormat("en-CA",{timeZone:"America/Argentina/Buenos_Aires",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date());
 return ["year","month","day"].map(tipo=>partes.find(p=>p.type===tipo)?.value).join("-");
};
const centavos=(v:number|string)=>Math.round(Number(v)*100);
export default function VentasPresencialesPage(){
 const {id}=useParams();return <Ventas key={id} id={Number(id)}/>;
}
function Ventas({id}:{id:number}){
 const [productos,setProductos]=useState<Producto[]>([]);
 const [resumen,setResumen]=useState<ResumenVentas|null>(null);
 const [fecha,setFecha]=useState("");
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
 useEffect(()=>{
  const ctrl=new AbortController();setCargando(true);setError("");setResumen(null);
  Promise.all([listarVentas(id,fecha,ctrl.signal),listarProductos(id)]).then(([r,p])=>{
   if(ctrl.signal.aborted)return;setResumen(r);setProductos(p.filter(x=>x.estado==="ACTIVO"));
  }).catch(e=>{if(!ctrl.signal.aborted)setError(e instanceof Error?e.message:"No pudimos cargar las ventas.")}).finally(()=>{if(!ctrl.signal.aborted)setCargando(false)});
  return()=>ctrl.abort();
 },[id,fecha,version]);
 const items=productos.filter(p=>carrito[p.id]>0);
 const total=items.reduce((s,p)=>s+centavos(p.precio)*carrito[p.id],0);
 const visibles=productos.filter(p=>p.nombre.toLocaleLowerCase("es-AR").includes(busqueda.trim().toLocaleLowerCase("es-AR")));
 const cambiar=(p:Producto,n:number)=>setCarrito(c=>({...c,[p.id]:Math.max(0,Math.min(p.stock,n))}));
 async function cobrar(){
  if(busy||(!intento.current&&!items.length))return;
  if(!intento.current){
   if(!window.confirm(`¿Confirmás que recibiste ${dinero(total/100)} por esta venta presencial? No se ejecuta ningún cobro electrónico.`))return;
   intento.current={operacion_id:crypto.randomUUID(),medio_pago:medio,total_confirmado:(total/100).toFixed(2),items:items.map(p=>({producto_id:p.id,cantidad:carrito[p.id],precio_unitario:(centavos(p.precio)/100).toFixed(2)}))};
  }
  setBusy(true);setPendiente(true);setError("");setAviso("");
  try{const v=await crearVenta(id,intento.current);intento.current=null;setPendiente(false);setCarrito({});setAviso(`Venta #${v.id} registrada por ${dinero(v.total)}.`);setFecha("");setVersion(n=>n+1)}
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
 return <PageContainer><section className="ventas-panel">
   <nav className="ventas-nav"><Link className="back-link" to={`/mis-comercios/${id}`}><ArrowLeft size={18}/> Mi comercio</Link><Button variant="secondary" disabled={busy||pendiente||cargando} onClick={()=>setVersion(n=>n+1)}><RefreshCw size={16}/> Actualizar</Button></nav>
   <header className="ventas-hero"><ShoppingCart size={32}/><div><h1>Ventas presenciales</h1><p>Registrá tus ventas y cobros recibidos en el local.</p></div></header>
   {error&&<p role="alert" className="ventas-error">{error}</p>}{aviso&&<p role="status">{aviso}</p>}
   {cargando&&<LoadingState message="Cargando actividad del comercio..."/>}
   {resumen&&!cargando&&<>
   <section className="ventas-card"><div className="ventas-nav"><h2>Resumen del día</h2><input aria-label="Fecha del historial" type="date" max={hoy()} value={fecha||resumen.fecha} disabled={busy||pendiente} onChange={e=>setFecha(e.target.value)}/></div>
   <div className="ventas-metrics"><div><span>Cobros presenciales registrados</span><strong>{dinero(resumen.total_cobrado)}</strong></div><div><span>Ventas válidas</span><strong>{resumen.cantidad}</strong></div></div>
   <div className="ventas-medios">{Object.entries(resumen.por_medio).map(([k,v])=><span key={k}>{medios[k as MedioPago]||k}: <b>{dinero(v)}</b></span>)}</div>
   <small>Registro interno; no es facturación fiscal ni confirma una operación bancaria.</small></section>
   <section className="ventas-card"><h2>Nueva venta</h2><p>Agregá productos, elegí el medio de pago y confirmá solo dinero efectivamente recibido.</p>
   <label className="ventas-search"><Search size={18}/><input placeholder="Buscar producto" aria-label="Buscar producto" value={busqueda} onChange={e=>setBusqueda(e.target.value)}/></label>
   <div className="ventas-productos">{visibles.map(p=><div className="ventas-fila" key={p.id}><div><strong>{p.nombre}</strong><small>{dinero(p.precio)} · Stock {p.stock}</small></div><div className="ventas-cantidad"><Button variant="secondary" disabled={busy||pendiente||!carrito[p.id]} onClick={()=>cambiar(p,(carrito[p.id]||0)-1)}>−</Button><span>{carrito[p.id]||0}</span><Button disabled={busy||pendiente||(carrito[p.id]||0)>=p.stock} onClick={()=>cambiar(p,(carrito[p.id]||0)+1)}>+</Button></div></div>)}
   {!visibles.length&&<p>No encontramos productos activos.</p>}</div>
   <label>Medio de pago<select value={medio} disabled={busy||pendiente} onChange={e=>setMedio(e.target.value as MedioPago)}>{Object.entries(medios).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
   <div className="ventas-nav"><span>Total de la venta</span><strong className="ventas-total">{dinero(total/100)}</strong></div>
   <Button disabled={busy||(!items.length&&!pendiente)} onClick={()=>void cobrar()}>{busy?"Registrando...":pendiente?"Reintentar misma venta":"Confirmar venta cobrada"}</Button>
   {pendiente&&<><small>Si hubo un error de conexión, reintentá con el mismo identificador para evitar duplicados. Antes de descartar, revisá el historial.</small><Button variant="secondary" disabled={busy} onClick={()=>{if(window.confirm("¿Descartar el intento y revisar el historial antes de registrar otra venta?")){intento.current=null;setPendiente(false);setCarrito({});setFecha("");setVersion(n=>n+1)}}}>Descartar y actualizar historial</Button></>}</section>
   <section className="ventas-card"><h2>Historial de ventas</h2>{!resumen.ventas.length&&<p>No hay ventas registradas en esta fecha.</p>}
   {resumen.ventas.map(v=><article className="ventas-registro" key={v.id}><div className="ventas-nav"><strong><Receipt size={16}/> Venta #{v.id} · {medios[v.medio_pago]}</strong><strong>{dinero(v.total)}</strong></div><small>{v.items.map(i=>`${i.cantidad} × ${i.nombre} (${dinero(i.precio_unitario)})`).join(" · ")}</small>{v.anulado_en?<small>ANULADA · {v.motivo_anulacion}</small>:v.fecha===hoy()&&<Button variant="secondary" disabled={busy||pendiente} onClick={()=>void anular(v.id)}>Anular registro</Button>}</article>)}</section>
   </>}
 </section></PageContainer>;
}
