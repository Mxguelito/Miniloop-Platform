import { createContext,useContext,useEffect,useRef,useState,type ReactNode } from "react";
import { Link,useLocation } from "react-router-dom";
import { Bell, BellOff, Check, ChevronRight, X, RefreshCw, Volume2, ShoppingBag, Package, Building2, Bike, Settings2, Inbox, Clock3, ArrowLeft, CheckCircle2 } from "lucide-react";
import { API_URL } from "../../services/api/client";
import { activityKey,unseen,changed,countArea,worldForPath,activityInMerchantHeader,isIncomingSale,filterActivity,initialActivityView,operationalActivity,type ActivityArea,type ActivitySnapshot,type ActivityItem,type NotificationHistory,type NotificationItem } from "../../utils/activity";
import {pushStatus,enablePush,disablePush,supportsPush} from "../../utils/push";
import sound from "../../assets/audio/miniloop-notification.mp3";
import saleSound from "../../assets/audio/miniloop-sale.mp3";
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
  const publicPage=["/","/login","/registro","/soluciones/consorcios","/legal"].includes(location.pathname);
  const world=worldForPath(location.pathname);
  if(!token||publicPage)return <>{children}</>;
  const communityId = location.pathname.match(/^\/consorcios\/(\d+)\/comercios\/?$/)?.[1];
  return <ActivityProvider key={token} communityId={communityId} token={token} world={world} inlineLauncher={world==="admin"||!!communityId||activityInMerchantHeader(location.pathname)}>{children}</ActivityProvider>;
}

function ActivityProvider({token,world,inlineLauncher,communityId,children}:{token:string;world:string;inlineLauncher:boolean;communityId?:string;children:ReactNode}){
  const [data,setData]=useState<ActivitySnapshot|null>(null),[seen,setSeen]=useState(new Set<string>());
  const [error,setError]=useState(false),[open,setOpen]=useState(false),[busy,setBusy]=useState(false);
  const [filter,setFilter]=useState<ActivityArea|"todo">("todo"),[enabled,setEnabled]=useState(false);
  const [soundMessage,setSoundMessage]=useState("");
  const [settings,setSettings]=useState(false);
  const [push,setPush]=useState<{available:boolean;active:boolean;key:string}|null>(null);
  const [pushBusy,setPushBusy]=useState(false),[pushMessage,setPushMessage]=useState("");
  useEffect(()=>{
    if(!open)return;
    let alive=true;
    void pushStatus(token).then(v=>{if(alive)setPush(v)}).catch(()=>{if(alive)setPush(null)});
    return()=>{alive=false};
  },[open,token]);
  const togglePush=async()=>{
    if(!push?.available||pushBusy)return;
    setPushBusy(true);setPushMessage("");
    try{
      if(push.active)await disablePush(token);else await enablePush(token,push.key);
      setPush(await pushStatus(token));
    }catch(e){setPushMessage(e instanceof Error?e.message:"No pudimos configurar el dispositivo.");}
    finally{setPushBusy(false);}
  };
  const [history,setHistory]=useState<NotificationHistory|null>(null),[historyMode,setHistoryMode]=useState(false);
  const [historyError,setHistoryError]=useState(false),[historyBusy,setHistoryBusy]=useState(false);
  const historyRequest=useRef(false),historyVersion=useRef(0),marking=useRef(false);
  const lastHistory=useRef<number|null>(null);
  const announce=(notice:{titulo:string;detalle:string;area:ActivityArea},sale=false)=>{
    lastAnnouncement.current=Date.now();setToast({...notice,historical:true});
    if(enabledRef.current&&(sale||Date.now()-lastSound.current>10000)){
      lastSound.current=Date.now();playSound(sale);
    }
  };
  const post=async(path:string,body:unknown)=>{
    const response=await fetch(API_URL+path,{method:"POST",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},body:JSON.stringify(body)});
    if(!response.ok)throw new Error("No se pudo guardar");
  };
  const loadHistory=async(before?:number)=>{
    if(historyRequest.current)return;
    historyRequest.current=true;setHistoryBusy(true);
    const version=historyVersion.current;
    try{
      const r=await fetch(API_URL+"/actividad/historial"+(before?"?antes="+before:""),{cache:"no-store",headers:{Authorization:"Bearer "+token}});
      if(!r.ok)throw new Error("Historial no disponible");
      const result:NotificationHistory=await r.json();
      if(localStorage.getItem("access_token")!==token||version!==historyVersion.current)return;
      if(!before){
        const newest=result.items[0]?.id??0;
        const latest=lastHistory.current;
        const fresh=latest===null?[]:result.items.filter(i=>i.id>latest&&!i.leida);
        lastHistory.current=Math.max(latest??0,newest);
        const sales=fresh.filter(isIncomingSale);
        if(sales.length)announce({titulo:sales.length===1?"¡Recibiste un pedido!":sales.length+" pedidos nuevos",
          detalle:"Entrá a tu negocio para preparar la venta.",area:"comercio"},true);
        else if(fresh.length)announce({titulo:fresh.length===1?fresh[0].titulo:fresh.length+" movimientos nuevos",
          detalle:fresh.length===1?fresh[0].detalle:"Revisá tu historial de actividad.",area:fresh[0].area});
      }
      setHistory(old=>before&&old?{...result,items:[...old.items,...result.items]}:result);setHistoryError(false);
    }catch{setHistoryError(true)}
    finally{historyRequest.current=false;setHistoryBusy(false);}
  };
  const readHistory=async(item?:NotificationItem)=>{
    if(marking.current||!history)return;
    marking.current=true;historyVersion.current++;
    try{
      await post("/actividad/historial/leer",item?{ids:[item.id]}:{hasta:history.items[0]?.id});
      setHistory(old=>old?{...old,items:old.items.map(i=>!item||item.id===i.id?{...i,leida:true}:i),
        sin_leer:item?Math.max(0,old.sin_leer-Number(!item.leida)):0}:old);
      setHistoryError(false);
    }catch{setHistoryError(true)}
    finally{marking.current=false;void loadHistory();}
  };
  const [toast,setToast]=useState<{titulo:string;detalle:string;area:ActivityArea;historical?:boolean}|null>(null);
  const previous=useRef<Set<string>|null>(null),user=useRef<number|null>(null),enabledRef=useRef(false);
  const audio=useRef<HTMLAudioElement|null>(null),lastSound=useRef(0),lastAnnouncement=useRef(0),refresh=useRef<()=>void>(()=>{});
  const button=useRef<HTMLButtonElement>(null);
  const dialog=useRef<HTMLDialogElement>(null);
  const closeButton=useRef<HTMLButtonElement>(null);
  const closePanel=()=>{setOpen(false);setSettings(false);};
  const location=useLocation();
  useEffect(()=>{
    const requested=new URLSearchParams(location.search).get("actividad")==="1";
    setOpen(requested);setSettings(false);setFilter("todo");
    if(requested)setHistoryMode(true);
  },[location.pathname,location.search]);
  useEffect(()=>{
    if(!("serviceWorker" in navigator))return;
    const receive=(e:MessageEvent)=>{if(e.data?.type==="MINILOOP_ACTIVITY_OPEN"){setOpen(true);setSettings(false);setFilter("todo");setHistoryMode(true);refresh.current();}};
    navigator.serviceWorker.addEventListener("message",receive);
    return()=>navigator.serviceWorker.removeEventListener("message",receive);
  },[]);
  useEffect(()=>{
    let active=true,request:AbortController|null=null;
    const update=async()=>{
      if(!active||request||document.hidden)return;
      const ctrl=new AbortController();request=ctrl;setBusy(true);
      try{
        const response=await fetch(API_URL+"/actividad",{cache:"no-store",signal:ctrl.signal,headers:{Authorization:"Bearer "+token}});
        if(response.status===401||response.status===403){if(active){setData(null);setHistory(null);historyVersion.current++;lastHistory.current=null;setSeen(new Set());setToast(null);previous.current=null;user.current=null;}throw new Error("Sesión no disponible");}
        if(!response.ok)throw new Error("Actividad no disponible");
        const result:ActivitySnapshot=await response.json();
        if(!active||localStorage.getItem("access_token")!==token)return;
        if(user.current!==result.usuario_id){
          user.current=result.usuario_id;previous.current=null;
          const preferencia=readSound(result.usuario_id);enabledRef.current=preferencia;setEnabled(preferencia);
        }
        const vistos=new Set([...readSeen(result.usuario_id),...(result.vistos??[])]);
        // Migrate this device's existing receipts without losing them during rollout.
        const localOnly=result.items.filter(i=>vistos.has(activityKey(i))&&!(result.vistos??[]).includes(activityKey(i))).map(activityKey);
        if(localOnly.length)void post("/actividad/vistas",{claves:localOnly}).catch(()=>{});
        if(!marking.current)await loadHistory();
        if(!active||localStorage.getItem("access_token")!==token)return;
        const nuevos=previous.current?changed(result.items,previous.current).filter(x=>!vistos.has(activityKey(x))):[];
        if(nuevos.length&&Date.now()-lastAnnouncement.current>1500){
          const primero=nuevos.find(i=>i.accion)??nuevos[0];
          setToast({titulo:nuevos.length===1?primero.titulo:nuevos.length+" avisos nuevos",
            detalle:nuevos.length===1?primero.detalle:"Revisá los cambios en tu centro de actividad.",area:primero.area});
        }
        if(nuevos.length&&enabledRef.current&&Date.now()-lastAnnouncement.current>1500&&Date.now()-lastSound.current>10000){
          lastSound.current=Date.now();playSound();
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
  useEffect(()=>{
    if(!open)return;
    const panel=dialog.current;
    if(panel&&!panel.open){panel.showModal();closeButton.current?.focus();}
    return()=>{if(panel?.open)panel.close();button.current?.focus();};
  },[open]);
  useEffect(()=>{if(!toast)return;const timer=window.setTimeout(()=>setToast(null),6500);return()=>window.clearTimeout(timer)},[toast]);
  const items=data?.items??[], pending=unseen(items,seen), acciones=items.filter(i=>i.accion).length;
  const totalAtencion=history?.sin_leer||items.filter(i=>i.accion||!seen.has(activityKey(i))).length;
  const count=(area:ActivityArea,context?:number)=>countArea(items,seen,area,context);
  const limited=(area:ActivityArea)=>data?.limitados.includes(area)??false;
  const mark=(selected:ActivityItem[])=>{
    if(!data)return;
    const next=new Set([...seen,...readSeen(data.usuario_id),...selected.map(activityKey)]);
    saveSeen(data.usuario_id,next);setSeen(next);
    void post("/actividad/vistas",{claves:selected.map(activityKey)}).catch(()=>{setSoundMessage("Visto en este dispositivo. Volveremos a sincronizar cuando haya conexión.")});
  };
  const toggleSound=()=>{
    if(!data)return;
    const next=!enabledRef.current;enabledRef.current=next;setEnabled(next);
    try{localStorage.setItem("ml-activity-sound-"+data.usuario_id,next?"on":"off");}catch{/* optional */}
    if(next)playSound();else{audio.current?.pause();setSoundMessage("");}
  };
  function playSound(sale=false){if(audio.current){audio.current.pause();const source=sale?saleSound:sound;
    // Reuse the gesture-authorized audio element for both effects.
    if(audio.current.getAttribute("src")!==source)audio.current.src=source;
    audio.current.currentTime=0;void audio.current.play().then(()=>setSoundMessage("")).catch(()=>setSoundMessage("Tocá Probar sonido para habilitarlo en este navegador."));}}
  const visible=operationalActivity(items,seen,filter);
  const historical=filterActivity(history?.items??[],filter);
  const openPanel=()=>{
    setSettings(false);setFilter("todo");
    setHistoryMode(initialActivityView(acciones,history?.sin_leer??0)==="history");
    setOpen(true);refresh.current();
  };
  const launcher=<button ref={button} type="button" className="activity-launch" aria-controls="ml-activity-panel" aria-expanded={open}
      aria-label={data?("Actividad, "+(history?.sin_leer??0)+" movimientos sin leer y "+acciones+" acciones pendientes"):"Abrir actividad"}
      onClick={openPanel} aria-haspopup="dialog">
      <Bell size={20}/><span>Actividad</span>{totalAtencion>0&&<b className="activity-badge">{totalAtencion}{data?.limitados.length?"+":""}</b>}
      {error&&<span className="activity-warning" aria-label="Sin actualizar">!</span>}
    </button>;
  return <Context.Provider value={{count,limited,ready:!!data&&!error,items}}><div className="ml-world" data-world={world} data-activity-inline={inlineLauncher||undefined}>
    {world==="admin"?<header className="admin-shell-bar">
      <Link to="/app" className="admin-shell-home" aria-label="Volver a MiniLoop"><ArrowLeft size={19}/><span><strong>MiniLoop</strong><small>Superadministración</small></span></Link>
      {launcher}
    </header>:communityId?<header className="comunidad-shell-bar"><Link to={`/consorcios/${communityId}`}><ArrowLeft size={18}/> Mi consorcio</Link>{launcher}</header>:inlineLauncher&&<div className="activity-inline-bar">{launcher}</div>}
    {children}
    <audio ref={audio} src={sound} preload="none"/>
    {!inlineLauncher&&launcher}
    {!open&&toast&&<aside className="activity-toast" data-area={toast.area} aria-live="polite"><button type="button" className="activity-toast-main" onClick={()=>{setToast(null);setOpen(true);setSettings(false);setFilter(toast.area);setHistoryMode(!!toast.historical)}}><Bell size={19}/><span><strong>{toast.titulo}</strong><small>{toast.detalle}</small></span><ChevronRight size={17}/></button><button type="button" aria-label="Descartar aviso visual" className="activity-icon-btn" onClick={()=>setToast(null)}><X size={17}/></button></aside>}
    {open&&<dialog ref={dialog} id="ml-activity-panel" className="activity-panel" aria-labelledby="activity-title"
      onCancel={e=>{e.preventDefault();closePanel()}}
      onClick={e=>{if(e.target===e.currentTarget){const r=e.currentTarget.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closePanel();}}}>
      <header className="activity-panel-head">
        <div className="activity-title-row">
          <span className="activity-heading-icon"><Bell size={23}/></span>
          <div><h2 id="activity-title">{settings?"Preferencias":"Actividad"}</h2><p>{settings?"Elegí cómo recibir avisos":"Tu bandeja de novedades"}</p></div>
        </div>
        <div className="activity-head-tools">
          {!settings&&<button type="button" className="activity-icon-btn" aria-label="Preferencias de notificaciones" onClick={()=>setSettings(true)}><Settings2 size={20}/></button>}
          <button ref={closeButton} type="button" className="activity-icon-btn" aria-label="Cerrar actividad" onClick={closePanel}><X size={21}/></button>
        </div>
      </header>
      {settings?<div className="activity-scroll activity-settings">
        <button type="button" className="activity-read" onClick={()=>setSettings(false)}><ArrowLeft size={17}/> Volver a actividad</button>
        <section className="activity-setting-card">
          <div className="activity-setting-title"><Volume2 size={21}/><div><h3>Sonidos</h3><p>Escuchá las novedades con MiniLoop abierto.</p></div></div>
          <button type="button" className="activity-setting-toggle" disabled={!data} aria-pressed={enabled} onClick={toggleSound}>{enabled?<Volume2 size={17}/>:<BellOff size={17}/>} Sonido {enabled?"activado":"apagado"}</button>
          {enabled&&<div className="activity-actions"><button type="button" onClick={()=>playSound()}>Probar aviso</button><button type="button" onClick={()=>playSound(true)}>Probar venta</button></div>}
          {soundMessage&&<p role="status" className="activity-note">{soundMessage}</p>}
        </section>
        <section className="activity-setting-card">
          <div className="activity-setting-title"><Bell size={21}/><div><h3>Avisos con MiniLoop cerrado</h3><p>Notificaciones del dispositivo.</p></div></div>
          {push?.available?<button className="activity-setting-toggle" type="button" disabled={pushBusy} onClick={()=>void togglePush()}>{push.active?"Desactivar en este dispositivo":"Activar en este dispositivo"}</button>:
          <p className="activity-note">{supportsPush()?"No habilitados en el servidor todavía.":"Disponibles en navegadores compatibles con MiniLoop instalado."}</p>}
          {pushMessage&&<p className="activity-note" role="status">{pushMessage}</p>}
        </section>
        <p className="activity-note">El sonido de las notificaciones fuera de MiniLoop depende del dispositivo.</p>
      </div>:<>
        <div className="activity-overview" aria-live="polite">
          <button type="button" aria-pressed={!historyMode} onClick={()=>{setFilter("todo");setHistoryMode(false)}}><span>Requieren acción</span><strong>{data?acciones+(data.limitados.length?"+":""):"—"}</strong></button>
          <button type="button" aria-pressed={historyMode} onClick={()=>{setFilter("todo");setHistoryMode(true);void loadHistory()}}><span>Sin leer</span><strong>{history?history.sin_leer:"—"}</strong></button>
        </div>
        <div className="activity-tabs activity-view-tabs" aria-label="Tipo de actividad">
          <button type="button" aria-pressed={!historyMode} onClick={()=>setHistoryMode(false)}><Inbox size={17}/> En curso</button>
          <button type="button" aria-pressed={historyMode} onClick={()=>{setHistoryMode(true);void loadHistory()}}><Clock3 size={17}/> Historial</button>
        </div>
        <div className="activity-tabs activity-filters" aria-label="Filtrar actividad">
          <button type="button" aria-pressed={filter==="todo"} onClick={()=>setFilter("todo")}>Todo</button>
          {areas.map(a=>{const Icon=categories[a].Icon;return <button type="button" key={a} data-area={a} aria-pressed={filter===a} onClick={()=>setFilter(a)}><Icon size={15}/>{categories[a].label}{!historyMode&&count(a)>0&&<b>{count(a)}{limited(a)?"+":""}</b>}</button>})}
        </div>
        <div className="activity-toolbar">
          <button type="button" className="activity-read" disabled={historyMode?!history?.sin_leer||historyBusy:!pending.length} onClick={()=>historyMode?void readHistory():mark(items)}><Check size={16}/>{historyMode?"Leer todo":"Marcar todo visto"}</button>
          <button type="button" className="activity-icon-btn" disabled={busy||historyBusy} aria-label="Actualizar actividad" onClick={()=>refresh.current()}><RefreshCw size={18}/></button>
        </div>
        <div className="activity-scroll">
          {(error||historyError&&historyMode)&&<p role="alert" className="activity-note">No pudimos actualizar. {data?"Mostramos la última consulta.":"Reintentá."}</p>}
          {historyMode?<div className="activity-list">
            {!history?<p className="activity-empty">{historyError?"Historial no disponible.":"Consultando historial…"}</p>:historical.length===0?<div className="activity-empty"><Clock3 size={28}/><strong>{filter==="todo"?"Todavía no hay movimientos":"No hay movimientos de esta área en la página cargada"}</strong><span>Los cambios registrados aparecen acá.</span></div>:historical.map(i=>{const Icon=categories[i.area].Icon;return <Link key={i.id} className="activity-item" data-area={i.area} data-unread={!i.leida} to={i.ruta} onClick={()=>{if(!i.leida)void readHistory(i);closePanel()}}>
              <span className="activity-item-icon"><Icon size={21}/></span><span><span className="activity-item-category">{categories[i.area].label}{!i.leida&&<b>Nuevo</b>}</span><strong>{i.titulo}</strong><small>{i.detalle}</small><small className="activity-date">{new Date(i.creada_en).toLocaleString("es-AR",{dateStyle:"short",timeStyle:"short"})}</small></span><ChevronRight size={18}/></Link>})}
            {history?.siguiente&&<button className="activity-read activity-more" disabled={historyBusy} onClick={()=>void loadHistory(history.siguiente??undefined)}>Ver movimientos anteriores</button>}
          </div>:<div className="activity-list">
            {!data?<p className="activity-empty">{error?"Actividad no disponible.":"Consultando avisos…"}</p>:visible.length===0?<div className="activity-empty"><CheckCircle2 size={32}/><strong>{filter==="todo"?"Estás al día":"No hay avisos en esta sección"}</strong><span>Las tareas y seguimientos aparecerán acá.</span></div>:visible.map(i=>{const Icon=categories[i.area].Icon;const isNew=!seen.has(activityKey(i));return <Link key={activityKey(i)} className="activity-item" data-area={i.area} data-unread={isNew} to={i.ruta} onClick={()=>{mark([i]);closePanel()}}>
              <span className="activity-item-icon"><Icon size={21}/></span><span><span className="activity-item-category">{categories[i.area].label}{isNew&&<b>Nuevo</b>}</span><strong>{i.titulo}</strong><small>{i.detalle}</small><span className="activity-item-status">{i.accion&&<b className="activity-pending">Requiere acción</b>}{!i.accion&&i.seguimiento&&<b>En curso</b>}</span></span><ChevronRight size={18}/></Link>})}
            {data?.limitados.length?<p className="activity-note">Hay más registros. Entrá al módulo para verlos todos.</p>:null}
          </div>}
        </div>
        <footer>{soundMessage&&<p role="status">{soundMessage}</p>}<span>{historyMode?"Leer un aviso no elimina el historial.":"Marcar visto no resuelve una tarea."}</span><small>Actualización cada 30 s con MiniLoop abierto.</small></footer>
      </>}
    </dialog>}
  </div></Context.Provider>
}
