import { API_URL } from "../services/api/client";

export const supportsPush = () => window.isSecureContext && "serviceWorker" in navigator &&
  "PushManager" in window && "Notification" in window;

async function send(path:string, token:string, body?:unknown, signal?:AbortSignal) {
  const r=await fetch(API_URL+"/actividad/push/"+path,{method:body===undefined?"GET":"POST",cache:"no-store",
    headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},body:body===undefined?undefined:JSON.stringify(body),signal});
  if(!r.ok)throw new Error("No pudimos modificar las notificaciones del dispositivo.");
  return r.status===204?null:await r.json();
}
async function registration(){
  const reg=await navigator.serviceWorker.getRegistration();
  if(!reg?.active)throw new Error("Actualizá MiniLoop e instalá la aplicación para recibir avisos.");
  return reg;
}
export async function pushStatus(token:string){
  const config=await send("config",token);
  if(!config.habilitado)return {available:false,active:false,key:""};
  if(!supportsPush())return {available:false,active:false,key:""};
  const reg=await navigator.serviceWorker.getRegistration();
  const sub=await reg?.pushManager.getSubscription();
  const result=sub?await send("estado",token,{endpoint:sub.endpoint}):null;
  return {available:true,active:!!result?.activo&&Notification.permission==="granted",key:String(config.clave_publica)};
}
function keyBytes(key:string){
  const padded=key.replace(/-/g,"+").replace(/_/g,"/").padEnd(Math.ceil(key.length/4)*4,"=");
  return Uint8Array.from(atob(padded),c=>c.charCodeAt(0));
}
export async function enablePush(token:string,key:string){
  if(!supportsPush()||!key)throw new Error("Este navegador todavía no tiene notificaciones habilitadas.");
  // Permission prompt is directly in the user gesture; no network awaits before it.
  const permission=await Notification.requestPermission();
  if(permission!=="granted")throw new Error("No otorgaste permiso. Podés cambiarlo en los ajustes del dispositivo.");
  const reg=await registration();
  const existing=await reg.pushManager.getSubscription();
  // An explicit activation renews this browser and prevents a stale account subscription.
  if(existing){
    await send("desuscribir",token,{endpoint:existing.endpoint});
    if(!await existing.unsubscribe())throw new Error("No pudimos renovar el dispositivo.");
  }
  const sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:keyBytes(key)});
  const keys=sub.toJSON().keys;
  try{
    await send("suscribir",token,{endpoint:sub.endpoint,p256dh:keys?.p256dh,auth:keys?.auth});
  }catch(e){await sub.unsubscribe().catch(()=>{});throw e;}
}
export async function disablePush(token:string){
  if(!supportsPush())return;
  const reg=await navigator.serviceWorker.getRegistration();
  const sub=await reg?.pushManager.getSubscription();
  if(!sub)return;
  const controller=new AbortController(),timer=window.setTimeout(()=>controller.abort(),2500);
  try{await send("desuscribir",token,{endpoint:sub.endpoint},controller.signal);}
  finally{window.clearTimeout(timer);await sub.unsubscribe();}
}
