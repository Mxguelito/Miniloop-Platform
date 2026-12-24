import {useEffect,useState} from "react";
import {Star, ShieldCheck} from "lucide-react";
import Button from "../ui/Button";
import {obtenerMiValoracion,guardarValoracion,quitarValoracion,obtenerValoraciones,type MiValoracion,type ResumenValoracion} from "../../services/api/valoracion-comercio";
import "../../styles/components/valoraciones-comercio.css";

export function ValoracionComercio({comercioId,propietario=false}:{comercioId:number;propietario?:boolean}){
  const [datos,setDatos]=useState<ResumenValoracion|null>(null);
  const [error,setError]=useState("");
  const [revision,setRevision]=useState(0);
  useEffect(()=>{
    const ctrl=new AbortController();setDatos(null);setError("");
    obtenerValoraciones(comercioId,ctrl.signal).then(r=>{if(!ctrl.signal.aborted)setDatos(r);}).catch(e=>{if(!ctrl.signal.aborted)setError(e instanceof Error?e.message:"No pudimos consultar valoraciones.");});
    return()=>ctrl.abort();
  },[comercioId,revision]);
  return <section className="valoracion-panel" aria-label="Valoraciones verificadas del comercio">
    <div className="valoracion-cabecera"><ShieldCheck size={24}/><div><h2>{propietario?"Experiencia de tus clientes":"Compras verificadas"}</h2><p>{propietario?"Valoración histórica, independiente del período de ventas.":"Opiniones numéricas de compradores con pedidos entregados."}</p></div></div>
    {error?<div role="alert" className="valoracion-error">{error}<Button variant="secondary" onClick={()=>setRevision(n=>n+1)}>Reintentar</Button></div>:!datos?<small role="status">Consultando valoraciones…</small>:datos.promedio!==null?<div className="valoracion-puntaje"><Star size={32} fill="currentColor"/><strong>{datos.promedio.toLocaleString("es-AR",{minimumFractionDigits:1,maximumFractionDigits:1})}<small> / 5</small></strong><div><b>{datos.compras_valoradas} compras valoradas</b><small>Promedio con igual peso por cliente.</small></div></div>:<div className="valoracion-sin-datos"><Star size={23}/><div><strong>Aún no hay suficientes valoraciones</strong><small>Se muestra el promedio a partir de tres compradores distintos.</small></div></div>}
  </section>;
}

const etiquetas=["Muy mala","Mala","Regular","Buena","Excelente"];
export function ValorarCompra({pedidoId}:{pedidoId:number}){
  const [datos,setDatos]=useState<MiValoracion|null>(null);
  const [seleccion,setSeleccion]=useState<number|null>(null);
  const [error,setError]=useState("");
  const [aviso,setAviso]=useState("");
  const [ocupado,setOcupado]=useState(false);
  const [revision,setRevision]=useState(0);
  useEffect(()=>{
    const ctrl=new AbortController();setError("");setDatos(null);setSeleccion(null);
    obtenerMiValoracion(pedidoId,ctrl.signal).then(r=>{if(!ctrl.signal.aborted){setDatos(r);setSeleccion(r.puntuacion);}}).catch(e=>{if(!ctrl.signal.aborted)setError(e instanceof Error?e.message:"No pudimos consultar tu valoración.");});
    return()=>ctrl.abort();
  },[pedidoId,revision]);
  async function guardar(quitar=false){
    if(ocupado||(!quitar&&(!datos?.puede_valorar||seleccion===null)))return;
    if(quitar&&!window.confirm("¿Quitar tu valoración de esta compra?"))return;
    setOcupado(true);setError("");setAviso("");
    try{const r=quitar?await quitarValoracion(pedidoId):await guardarValoracion(pedidoId,seleccion!);setDatos(r);setSeleccion(r.puntuacion);setAviso(quitar?"Valoración eliminada.":"Gracias, tu valoración quedó guardada.");}
    catch(e){setError(e instanceof Error?e.message:"No pudimos actualizar tu valoración.");}
    finally{setOcupado(false);}
  }
  if(datos&&!datos.puede_valorar&&datos.puntuacion===null)return null;
  return <section className="valoracion-panel" aria-label="Valorar compra">
    <div className="valoracion-cabecera"><Star size={24}/><div><h2>¿Cómo fue tu experiencia con el comercio?</h2><p>Tu puntuación contribuye al promedio, sin identificarte públicamente. La entrega se califica por separado.</p></div></div>
    {error&&<div className="valoracion-error" role="alert">{error}{!datos&&<Button variant="secondary" onClick={()=>setRevision(n=>n+1)}>Reintentar</Button>}</div>}
    {aviso&&<p className="valoracion-aviso" role="status">{aviso}</p>}
    {!datos&&!error&&<small role="status">Consultando tu valoración…</small>}
    {datos&&<><div className="valoracion-estrellas" role="group" aria-label="Elegí una puntuación de 1 a 5">{etiquetas.map((label,i)=><button type="button" key={label} aria-label={`${i+1} de 5: ${label}`} aria-pressed={seleccion===i+1} disabled={ocupado||!datos.puede_valorar} className={seleccion!==null&&seleccion>=i+1?"estrella-elegida":""} onClick={()=>setSeleccion(i+1)}><Star size={30} fill={seleccion!==null&&seleccion>=i+1?"currentColor":"none"}/></button>)}</div>
      <small className="valoracion-etiqueta">{seleccion?`${seleccion} de 5 · ${etiquetas[seleccion-1]}`:"Elegí una puntuación"}</small>
      <div className="valoracion-acciones">{datos.puntuacion!==null&&<Button variant="secondary" disabled={ocupado} onClick={()=>void guardar(true)}>Quitar valoración</Button>}{datos.puede_valorar&&<Button disabled={ocupado||seleccion===null||datos.puntuacion===seleccion} onClick={()=>void guardar()}>{ocupado?"Guardando…":datos.puntuacion!==null?"Actualizar valoración":"Guardar valoración"}</Button>}</div>
    </>}
  </section>;
}
