import { useEffect, useState } from "react";
import { Clock, FileCheck2, RefreshCw, Trash2 } from "lucide-react";
import { listarHistorialDocumentos } from "../../services/api/community-documents";
import type { EventoDocumento } from "../../services/api/community-documents";

export default function HistorialDocumentos({consorcioId}: {consorcioId:number}) {
  const [items,setItems]=useState<EventoDocumento[]>([]);
  const [cursor,setCursor]=useState<number|null>(null);
  const [siguiente,setSiguiente]=useState<number|null>(null);
  const [recarga,setRecarga]=useState(0);
  const [cargando,setCargando]=useState(true);
  const [error,setError]=useState("");
  useEffect(()=>{
    const ctrl=new AbortController();
    setCargando(true);setError("");
    listarHistorialDocumentos(consorcioId,cursor,ctrl.signal).then(r=>{
      if(ctrl.signal.aborted)return;
      setItems(prev=>cursor===null?r.items:[...prev,...r.items.filter(x=>!prev.some(y=>y.id===x.id))]);
      setSiguiente(r.siguiente);
    }).catch(e=>{if(!ctrl.signal.aborted)setError(e instanceof Error?e.message:"No pudimos cargar el historial.");})
      .finally(()=>{if(!ctrl.signal.aborted)setCargando(false);});
    return ()=>ctrl.abort();
  },[consorcioId,cursor,recarga]);
  function actualizar(){setCursor(null);setItems([]);setSiguiente(null);setRecarga(n=>n+1);}
  return <section className="communications-hub__feed doc-history" aria-label="Historial de documentos">
    <header className="doc-history-heading"><div><h2><Clock size={22}/> Historial de documentos</h2><p>Publicaciones y eliminaciones registradas desde la incorporación de esta función.</p></div>
      <button type="button" className="communications-hub__publish" onClick={actualizar} disabled={cargando}><RefreshCw size={16}/> Actualizar</button></header>
    {error&&<p className="communications-hub__error" role="alert">{error}</p>}
    {!cargando&&!error&&items.length===0&&<p>Todavía no hay operaciones registradas.</p>}
    {items.map(e=><article className="doc-history-event" key={e.id}>
      <span className="doc-history-icon" data-removed={e.accion==="ELIMINADO"}>{e.accion==="PUBLICADO"?<FileCheck2 size={20}/>:<Trash2 size={20}/>}</span>
      <div><strong>{e.accion==="PUBLICADO"?"Documento publicado":"Documento eliminado"}</strong><small>Archivo #{e.documento_id} · Usuario #{e.actor_id}</small><time dateTime={e.creado_en}>{new Date(e.creado_en).toLocaleString("es-AR",{timeZone:"America/Argentina/Buenos_Aires",dateStyle:"short",timeStyle:"short"})}</time></div>
    </article>)}
    {cargando&&<p role="status">Consultando historial…</p>}
    {siguiente!==null&&!cargando&&!error&&<button className="communications-hub__publish" onClick={()=>setCursor(siguiente)} type="button">Ver operaciones anteriores</button>}
    <small>Solo administradores de este consorcio. No registra descargas ni recupera archivos eliminados.</small>
  </section>
}
