import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import PageContainer from "../../components/ui/PageContainer";
import { obtenerConsorcio } from "../../services/api";
import { API_URL } from "../../services/api/client";
import "../../styles/components/community-requests.css";
import "../../styles/components/community-calendar.css";
const categorias = ["ASAMBLEA","MANTENIMIENTO","SEGURIDAD","VENCIMIENTO","OTRO"] as const;
type Datos = {titulo:string;fecha:string;categoria:typeof categorias[number];descripcion:string};
type Evento = Datos & {id:number};
const fechaLocal=(d:Date)=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");
const inicial=():Datos=>({titulo:"",fecha:fechaLocal(new Date()),categoria:"ASAMBLEA",descripcion:""});
async function api(id:number,suffix="",method="GET",body?:Datos){
 const token=localStorage.getItem("access_token");
 if(!token)throw new Error("Iniciá sesión.");
 const res=await fetch(`${API_URL}/consorcios/${id}/eventos${suffix}`,{method,cache:"no-store",headers:{Authorization:`Bearer ${token}`,"Content-Type":"application/json"},body:body?JSON.stringify(body):undefined});
 if(!res.ok)throw new Error("No pudimos gestionar el calendario.");
 return res.status===204?null:res.json();
}
export default function CalendarioPage(){
 const {id}=useParams();const cid=Number(id);
 const [mes,setMes]=useState(()=>new Date(new Date().getFullYear(),new Date().getMonth(),1));
 const [dia,setDia]=useState(fechaLocal(new Date()));
 const [eventos,setEventos]=useState<Evento[]>([]);
 const [admin,setAdmin]=useState(false);const [listo,setListo]=useState(false);const [error,setError]=useState("");const [ocupado,setOcupado]=useState(false);
 const [datos,setDatos]=useState<Datos>(inicial);const [editando,setEditando]=useState<number|null>(null);
 useEffect(()=>{let activo=true;setListo(false);setAdmin(false);setEventos([]);setError("");Promise.all([obtenerConsorcio(cid),api(cid)]).then(([c,items])=>{if(activo){setAdmin(c.rol==="ADMINISTRADOR");setEventos(items);setListo(true);}}).catch(e=>{if(activo)setError(e.message);});return()=>{activo=false;};},[cid]);
 const mover=(n:number)=>setMes(m=>new Date(m.getFullYear(),m.getMonth()+n,1));
 const offset=(mes.getDay()+6)%7;const dias=new Date(mes.getFullYear(),mes.getMonth()+1,0).getDate();
 const proximos=eventos.filter(e=>e.fecha>=fechaLocal(new Date())).sort((a,b)=>a.fecha.localeCompare(b.fecha)).slice(0,5);
 async function guardar(){if(!admin||ocupado)return;setOcupado(true);setError("");try{const item:Evento=await api(cid,editando===null?"":"/"+editando,editando===null?"POST":"PUT",datos);setEventos(prev=>[...prev.filter(e=>e.id!==item.id),item]);setDia(item.fecha);setMes(new Date(Number(item.fecha.slice(0,4)),Number(item.fecha.slice(5,7))-1,1));setEditando(null);setDatos(inicial());}catch(e){setError(e instanceof Error?e.message:"Error");}finally{setOcupado(false);}}
 async function eliminar(e:Evento){if(!admin||ocupado||!window.confirm("¿Eliminar evento?"))return;setOcupado(true);try{await api(cid,"/"+e.id,"DELETE");setEventos(prev=>prev.filter(x=>x.id!==e.id));if(editando===e.id){setEditando(null);setDatos(inicial());}}catch(e){setError(e instanceof Error?e.message:"Error");}finally{setOcupado(false);}}
 return <PageContainer><section className="communications-hub requests-hub"><Link className="communications-hub__back" to={`/consorcios/${id}`}>← Mi consorcio</Link><header className="communications-hub__header"><CalendarDays size={30}/><div><h1>Calendario comunitario</h1><p>Organizá las fechas importantes de tu comunidad.</p></div></header>{error&&<p role="alert">{error}</p>}{listo&&<><div className="calendar-premium"><div className="calendar-toolbar"><button onClick={()=>mover(-1)} aria-label="Mes anterior"><ChevronLeft/></button><h2>{mes.toLocaleDateString("es-AR",{month:"long",year:"numeric"})}</h2><button onClick={()=>mover(1)} aria-label="Mes siguiente"><ChevronRight/></button><button onClick={()=>{const h=new Date();setMes(new Date(h.getFullYear(),h.getMonth(),1));setDia(fechaLocal(h));}}>Hoy</button></div><div className="calendar-grid">{["Lun","Mar","Mié","Jue","Vie","Sáb","Dom"].map(d=><small key={d}>{d}</small>)}{Array.from({length:offset},(_,i)=><span key={"empty"+i}/>)}{Array.from({length:dias},(_,i)=>{const f=fechaLocal(new Date(mes.getFullYear(),mes.getMonth(),i+1));const items=eventos.filter(e=>e.fecha===f);return <button key={f} aria-pressed={dia===f} className={dia===f?"calendar-selected":""} onClick={()=>{setDia(f);if(editando===null)setDatos(v=>({...v,fecha:f}));}}>{i+1}<span className="calendar-dots">{items.slice(0,4).map(e=><i key={e.id} className={"event-"+e.categoria.toLowerCase()}/>)}</span></button>;})}</div></div><div className="calendar-panels"><article className="communications-hub__card"><h2>Agenda del {dia.split("-").reverse().join("/")}</h2>{eventos.filter(e=>e.fecha===dia).length===0&&<p>No hay eventos.</p>}{eventos.filter(e=>e.fecha===dia).map(e=><div className="calendar-event" key={e.id}><small>{e.categoria}</small><h3>{e.titulo}</h3><p>{e.descripcion}</p>{admin&&<div className="calendar-toolbar"><button disabled={ocupado} onClick={()=>{setEditando(e.id);setDatos({titulo:e.titulo,fecha:e.fecha,categoria:e.categoria,descripcion:e.descripcion});}}>Editar</button><button disabled={ocupado} onClick={()=>void eliminar(e)}>Eliminar</button></div>}</div>)}</article><article className="communications-hub__card"><h2>Próximos eventos</h2>{proximos.length===0&&<p>No hay eventos próximos.</p>}{proximos.map(e=><button className="calendar-upcoming" key={e.id} onClick={()=>{setDia(e.fecha);setMes(new Date(Number(e.fecha.slice(0,4)),Number(e.fecha.slice(5,7))-1,1));}}>{e.fecha.split("-").reverse().join("/")} · {e.titulo}</button>)}</article></div>{admin&&<article className="communications-hub__card"><h2>{editando===null?"Nuevo evento":"Editar evento"}</h2><form className="requests-form" onSubmit={e=>{e.preventDefault();void guardar();}}><label>Título<input required maxLength={150} value={datos.titulo} onChange={e=>setDatos(v=>({...v,titulo:e.target.value}))}/></label><label>Fecha<input required type="date" value={datos.fecha} onChange={e=>setDatos(v=>({...v,fecha:e.target.value}))}/></label><label>Categoría<select value={datos.categoria} onChange={e=>setDatos(v=>({...v,categoria:e.target.value as Datos["categoria"]}))}>{categorias.map(c=><option key={c}>{c}</option>)}</select></label><label>Descripción<textarea maxLength={2000} value={datos.descripcion} onChange={e=>setDatos(v=>({...v,descripcion:e.target.value}))}/></label><button className="communications-hub__publish" disabled={ocupado}>Guardar evento</button>{editando!==null&&<button type="button" onClick={()=>{setEditando(null);setDatos(inicial());}}>Cancelar</button>}</form></article>}</>}</section></PageContainer>;
}
