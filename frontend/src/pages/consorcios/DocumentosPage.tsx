import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, FolderOpen, FileText, Download, Trash2, Upload } from "lucide-react";
import PageContainer from "../../components/ui/PageContainer";
import LoadingState from "../../components/ui/LoadingState";
import { obtenerConsorcio } from "../../services/api";
import { listarDocumentos, publicarDocumento, eliminarDocumento, descargarDocumento } from "../../services/api/community-documents";
import type { Documento, CategoriaDocumento } from "../../services/api/community-documents";
import "../../styles/components/community-requests.css";
const categorias: Record<CategoriaDocumento,string> = { REGLAMENTO:"Reglamento", ACTA:"Acta", CIRCULAR:"Circular", OTRO:"Otro" };

export default function DocumentosPage() {
  const { id } = useParams();
  const consorcioId = Number(id);
  const [admin,setAdmin] = useState(false);
  const [documentos,setDocumentos] = useState<Documento[]>([]);
  const [cargando,setCargando] = useState(true);
  const [listo,setListo] = useState(false);
  const [ocupado,setOcupado] = useState(false);
  const [error,setError] = useState("");
  const [mensaje,setMensaje] = useState("");
  const [titulo,setTitulo] = useState("");
  const [categoria,setCategoria] = useState<CategoriaDocumento>("REGLAMENTO");
  const [archivo,setArchivo] = useState<File|null>(null);
  const [busqueda,setBusqueda] = useState("");
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    let activo = true;
    setCargando(true); setListo(false); setAdmin(false); setDocumentos([]); setError(""); setMensaje(""); setArchivo(null); setTitulo(""); setBusqueda("");
    Promise.all([obtenerConsorcio(consorcioId),listarDocumentos(consorcioId)]).then(([c,items]) => {
      if (activo) { setAdmin(c.rol === "ADMINISTRADOR"); setDocumentos(items); setListo(true); }
    }).catch(e => { if (activo) setError(e instanceof Error ? e.message : "No pudimos cargar los documentos."); }).finally(() => { if (activo) setCargando(false); });
    return () => { activo = false; };
  },[consorcioId]);
  async function operar(accion: () => Promise<void>) {
    if (ocupado) return;
    setOcupado(true); setError(""); setMensaje("");
    try { await accion(); } catch(e) { setError(e instanceof Error ? e.message : "No pudimos completar la operación."); } finally { setOcupado(false); }
  }
  async function publicar() {
    if (!admin || !archivo || !titulo.trim()) return;
    if (archivo.size > 5*1024*1024 || !archivo.name.toLowerCase().endsWith(".pdf")) { setError("Seleccioná un PDF de hasta 5 MB."); return; }
    await operar(async () => {
      const nuevo = await publicarDocumento(consorcioId,titulo.trim(),categoria,archivo);
      setDocumentos(prev => [nuevo,...prev]); setTitulo(""); setArchivo(null); if(input.current) input.current.value = ""; setMensaje("Documento publicado.");
    });
  }
  const visibles = documentos.filter(d => (d.titulo+" "+categorias[d.categoria]).toLocaleLowerCase("es-AR").includes(busqueda.trim().toLocaleLowerCase("es-AR")));
  return <PageContainer><section className="communications-hub requests-hub">
    <nav className="communications-hub__nav"><Link className="communications-hub__back" to={`/consorcios/${id}`}><ArrowLeft size={18}/> Mi consorcio</Link><span className="communications-hub__brand">MINILOOP</span></nav>
    <header className="communications-hub__header"><div className="communications-hub__header-icon"><FolderOpen size={27}/></div><div><h1>Documentación</h1><p>Archivos oficiales de tu comunidad.</p></div></header>
    {error && <div className="communications-hub__error" role="alert">{error}</div>}{mensaje && <div className="communications-hub__success" role="status">{mensaje}</div>}
    {cargando ? <LoadingState message="Cargando documentos..."/> : listo && <div className={`communications-hub__layout ${admin ? "" : "communications-hub__layout--reader"}`}>
      {admin && <article className="communications-hub__composer"><h2>Publicar documento</h2><form className="requests-form" onSubmit={e=>{e.preventDefault();void publicar();}}>
        <label>Título<input required maxLength={150} value={titulo} onChange={e=>setTitulo(e.target.value)} disabled={ocupado}/></label>
        <label>Categoría<select value={categoria} onChange={e=>setCategoria(e.target.value as CategoriaDocumento)} disabled={ocupado}>{Object.entries(categorias).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
        <label>Archivo PDF (máximo 5 MB)<input ref={input} type="file" accept=".pdf,application/pdf" required disabled={ocupado} onChange={e=>setArchivo(e.target.files?.[0]??null)}/></label>
        <button className="communications-hub__publish" disabled={ocupado||!archivo||!titulo.trim()}><Upload size={17}/> Publicar</button>
      </form></article>}
      <section className="communications-hub__feed"><h2>Biblioteca</h2><div className="requests-form"><label>Buscar documentos<input type="search" value={busqueda} onChange={e=>setBusqueda(e.target.value)}/></label></div>
        <div className="communications-hub__list">{visibles.length===0 && <p>No hay documentos para mostrar.</p>}{visibles.map(d=><article key={d.id} className="communications-hub__card">
          <div className="communications-hub__card-header"><div className="communications-hub__card-icon"><FileText size={22}/></div><div className="communications-hub__card-info"><h3>{d.titulo}</h3><small>{categorias[d.categoria]} · PDF · {new Date(d.creado_en).toLocaleDateString("es-AR")}</small></div></div>
          <div className="documents-actions"><button type="button" className="communications-hub__publish" disabled={ocupado} onClick={()=>void operar(()=>descargarDocumento(consorcioId,d.id))}><Download size={16}/> Descargar</button>
          {admin && <button type="button" className="documents-delete" disabled={ocupado} onClick={()=>{if(window.confirm("¿Eliminar este documento definitivamente?")) void operar(async()=>{await eliminarDocumento(consorcioId,d.id);setDocumentos(prev=>prev.filter(x=>x.id!==d.id));setMensaje("Documento eliminado.");});}}><Trash2 size={16}/> Eliminar</button>}</div>
        </article>)}</div>
      </section></div>}
  </section></PageContainer>;
}
