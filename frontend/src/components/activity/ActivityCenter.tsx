import { createContext,useContext,useEffect,useRef,useState,type ReactNode } from "react";
import { Link,useLocation } from "react-router-dom";
import { Bell, BellOff, Check, ChevronRight, X, RefreshCw, Volume2, ShoppingBag, Package, Building2, Bike } from "lucide-react";
import { API_URL } from "../../services/api/client";
import { activityKey,unseen,changed,countArea,worldForPath,type ActivityArea,type ActivitySnapshot,type ActivityItem } from "../../utils/activity";
import sound from "../../assets/audio/miniloop-notification.mp3";
import "../../styles/components/activity-worlds.css";

const categories = {
  comercio: {label:"Compras y ventas",Icon:ShoppingBag},
  pedidos: {label:"Mis pedidos",Icon:Package},
  consorcio: {label:"Consorcios",Icon:Building2},
  delivery: {label:"Delivery",Icon:Bike},
};
const areas = Object.keys(categories) as ActivityArea[];
const Context=createContext<{count:(area:ActivityArea,context?:number)=>number;limited:(area:ActivityArea)=>boolean;ready:boolean; items:ActivityItem[]}>({count:()=>0,limited:()=>false,ready:false,items:[]});
export const useActivity=()=>useContext(Context);
function readSeen(id:number):Set<string>{
  try {const data:unknown=JSON.parse(localStorage.getItem("ml-activity-seen-"+id)||"[]");return new Set(Array.isArray(data)?data.filter(x=>typeof x==="string").slice(-2000):[]);}catch{return new Set();}
}
function readSound(id:number){try{return localStorage.getItem("ml-activity-sound-"+id)==="on";}catch{return false;}}
function saveSeen(id:number,keys:Set<string>){try{localStorage.setItem("ml-activity-seen-"+id,JSON.stringify([...keys].slice(-2000)));}catch{/* private browsing */}}

export function ActivityShell({children}:{children:ReactNode}){
  const location=useLocation();
  const token=localStorage.getItem("access_token");
  const publicPage=["/","/login","/registro","/soluciones/consorcios"].includes(location.pathname);
  const world=worldForPath(location.pathname);
  if(!token||publicPage)return <>{children}</>;
  return <ActivityProvider key={token} token={token} world={world}>{children}</ActivityProvider>;
}

function ActivityProvider({token,world,children}:{token:string;world:string;children:ReactNode}){
  const [data,setData]=useState<ActivitySnapshot|null>(null),[seen,setSeen]=useState(new Set<string>());
  const [error,setError]=useState(false),[open,setOpen]=useState(false),[busy,setBusy]=useState(false);
  const [filter,setFilter]=useState<ActivityArea|"todo">("todo"),[enabled,setEnabled]=useState(false);
  const [soundMessage,setSoundMessage]=useState("");
  const [toast,setToast]=useState<{titulo:string;detalle:string;area:ActivityArea}|null>(null);
  const previous=useRef<Set<string>|null>(null),user=useRef<number|null>(null),enabledRef=useRef(false);
  const audio=useRef<HTMLAudioElement|null>(null),lastSound=useRef(0),refresh=useRef<()=>void>(()=>{});
  const button=useRef<HTMLButtonElement>(null);
  const location=useLocation();
  useEffect(()=>{setOpen(false)},[location.pathname]);
  useEffect(()=>{
    let active=true,request:AbortController|null=null;
    const update=async()=>{
      if(!active||request||document.hidden)return;
      const ctrl=new AbortController();request=ctrl;setBusy(true);
      try{
        const response=await fetch(API_URL+"/actividad",{cache:"no-store",signal:ctrl.signal,headers:{Authorization:"Bearer "+token}});
        if(response.status===401||response.status===403){if(active){setData(null);setSeen(new Set());setToast(null);previous.current=null;user.current=null;}throw new Error("Sesión no disponible");}
        if(!response.ok)throw new Error("Actividad no disponible");
        const result:ActivitySnapshot=await response.json();
        if(!active||localStorage.getItem("access_token")!==token)return;
        if(user.current!==result.usuario_id){
          user.current=result.usuario_id;previous.current=null;
          const preferencia=readSound(result.usuario_id);enabledRef.current=preferencia;setEnabled(preferencia);
        }
        const vistos=readSeen(result.usuario_id);
        const nuevos=previous.current?changed(result.items,previous.current).filter(x=>!vistos.has(activityKey(x))):[];
        if(nuevos.length){
          const primero=nuevos.find(i=>i.accion)??nuevos[0];
          setToast({titulo:nuevos.length===1?primero.titulo:nuevos.length+" avisos nuevos",
            detalle:nuevos.length===1?primero.detalle:"Revisá los cambios en tu centro de actividad.",area:primero.area});
        }
        if(nuevos.length&&enabledRef.current&&Date.now()-lastSound.current>10000&&audio.current){
          lastSound.current=Date.now();audio.current.currentTime=0;
          void audio.current.play().catch(()=>{if(active)setSoundMessage("Tocá Probar sonido para habilitarlo en este navegador.")});
        }
        previous.current=new Set(result.items.map(activityKey));setSeen(vistos);setData(result);setError(false);
      }catch{if(active&&!ctrl.signal.aborted)setError(true);}
      finally{if(request===ctrl)request=null;if(active)setBusy(false);}
    };
    refresh.current=()=>void update();void update();
    const timer=window.setInterval(update,30000);
    window.addEventListener("focus",update);document.addEventListener("visibilitychange",update);
    return()=>{active=false;request?.abort();window.clearInterval(timer);window.removeEventListener("focus",update);document.removeEventListener("visibilitychange",update);refresh.current=()=>{};};
  },[token]);
  useEffect(()=>{if(!open)return;const close=(event:KeyboardEvent)=>{if(event.key==="Escape"){setOpen(false);button.current?.focus()}};document.addEventListener("keydown",close);return()=>document.removeEventListener("keydown",close)},[open]);
  useEffect(()=>{if(!toast)return;const timer=window.setTimeout(()=>setToast(null),6500);return()=>window.clearTimeout(timer)},[toast]);
  const items=data?.items??[], pending=unseen(items,seen), acciones=items.filter(i=>i.accion).length;
  const totalAtencion=items.filter(i=>i.accion||!seen.has(activityKey(i))).length;
  const count=(area:ActivityArea,context?:number)=>countArea(items,seen,area,context);
  const limited=(area:ActivityArea)=>data?.limitados.includes(area)??false;
  const mark=(selected:ActivityItem[])=>{
    if(!data)return;
    const next=new Set([...seen,...readSeen(data.usuario_id),...selected.map(activityKey)]);
    saveSeen(data.usuario_id,next);setSeen(next);
  };
  const toggleSound=()=>{
    if(!data)return;
    const next=!enabledRef.current;enabledRef.current=next;setEnabled(next);
    try{localStorage.setItem("ml-activity-sound-"+data.usuario_id,next?"on":"off");}catch{/* optional */}
    if(next)playSound();else{audio.current?.pause();setSoundMessage("");}
  };
  function playSound(){if(audio.current){audio.current.currentTime=0;void audio.current.play().then(()=>setSoundMessage("")).catch(()=>setSoundMessage("El navegador no permite reproducir sonido ahora."));}}
  const visible=items.filter(i=>filter==="todo"||i.area===filter).sort((a,b)=>Number(b.accion)-Number(a.accion)||Number(!seen.has(activityKey(b)))-Number(!seen.has(activityKey(a))));
  return <Context.Provider value={{count,limited,ready:!!data&&!error,items}}><div className="ml-world" data-world={world}>
    {children}
    <audio ref={audio} src={sound} preload="none"/>
    <button ref={button} type="button" className="activity-launch" aria-controls="ml-activity-panel" aria-expanded={open}
      aria-label={data?("Actividad, "+pending.length+" avisos nuevos y "+acciones+" pendientes"):"Abrir actividad"}
      onClick={()=>{setOpen(x=>!x);refresh.current();}}>
      <Bell size={20}/><span>Actividad</span>{totalAtencion>0&&<b className="activity-badge">{totalAtencion}{data?.limitados.length?"+":""}</b>}
      {error&&<span className="activity-warning" aria-label="Sin actualizar">!</span>}
    </button>
    {!open&&toast&&<aside className="activity-toast" data-area={toast.area} aria-live="polite"><button type="button" className="activity-toast-main" onClick={()=>{setToast(null);setOpen(true);setFilter(toast.area)}}><Bell size={19}/><span><strong>{toast.titulo}</strong><small>{toast.detalle}</small></span><ChevronRight size={17}/></button><button type="button" aria-label="Descartar aviso visual" className="activity-icon-btn" onClick={()=>setToast(null)}><X size={17}/></button></aside>}
    {open&&<section id="ml-activity-panel" className="activity-panel" aria-label="Centro de actividad">
      <header><div><h2>Centro de actividad</h2><p aria-live="polite">{data?pending.length+" nuevos · "+acciones+" pendientes":"Consultando avisos…"}</p></div><button type="button" className="activity-icon-btn" aria-label="Cerrar" onClick={()=>{setOpen(false);button.current?.focus()}}><X size={21}/></button></header>
      <div className="activity-actions"><button type="button" onClick={()=>refresh.current()} disabled={busy}><RefreshCw size={16}/> Actualizar</button><button type="button" disabled={!data} aria-pressed={enabled} onClick={toggleSound}>{enabled?<Volume2 size={16}/>:<BellOff size={16}/>} Sonido {enabled?"activado":"apagado"}</button>{enabled&&<button type="button" onClick={playSound}>Probar sonido</button>}</div>
      {soundMessage&&<p role="status" className="activity-note">{soundMessage}</p>}
      {error&&<p role="alert" className="activity-note">No pudimos actualizar. {data?"Mostramos la última consulta.":"Reintentá."}</p>}
      <div className="activity-tabs" aria-label="Filtrar actividad"><button aria-pressed={filter==="todo"} onClick={()=>setFilter("todo")}>Todo</button>{areas.map(a=><button key={a} data-area={a} aria-pressed={filter===a} onClick={()=>setFilter(a)}>{categories[a].label} {count(a)>0&&<b>{count(a)}{limited(a)?"+":""}</b>}</button>)}</div>
      {data&&<button className="activity-read" disabled={!pending.length} onClick={()=>mark(items)}><Check size={16}/> Marcar avisos como vistos</button>}
      <div className="activity-list">{data&&visible.length===0?<p className="activity-empty">No hay avisos en esta sección.</p>:visible.map(i=>{const Icon=categories[i.area].Icon;const isNew=!seen.has(activityKey(i));return <Link key={activityKey(i)} className="activity-item" data-area={i.area} to={i.ruta} onClick={()=>{mark([i]);setOpen(false)}}>
        <span className="activity-item-icon"><Icon size={20}/></span><span><strong>{i.titulo}</strong><small>{i.detalle}</small><span className="activity-item-status">{isNew&&<b>Nuevo</b>}{i.accion&&<b>Pendiente</b>}{!i.accion&&i.seguimiento&&<b>En curso</b>}</span></span><ChevronRight size={18}/></Link>})}</div>
      {data?.limitados.length? <p className="activity-note">Hay más registros. Entrá al módulo para verlos todos.</p>:null}
      <footer>Se actualiza cada 30 segundos con MiniLoop abierto. Marcar visto no resuelve una acción.</footer>
    </section>}
  </div></Context.Provider>
}
