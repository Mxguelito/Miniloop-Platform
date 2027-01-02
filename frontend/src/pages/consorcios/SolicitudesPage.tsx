import BrandMark from "../../components/branding/BrandMark";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ClipboardList, Send } from "lucide-react";
import PageContainer from "../../components/ui/PageContainer";
import LoadingState from "../../components/ui/LoadingState";
import { obtenerConsorcio, listarMiembrosConsorcio } from "../../services/api";
import { listarSolicitudes, crearSolicitud, actualizarSolicitud } from "../../services/api/community-requests";
import type { Solicitud, CategoriaSolicitud, EstadoSolicitud } from "../../services/api/community-requests";
import "../../styles/components/community-requests.css";

const categorias: Record<CategoriaSolicitud,string> = { MANTENIMIENTO:"Mantenimiento", LIMPIEZA:"Limpieza", SEGURIDAD:"Seguridad", OTRO:"Otro" };
const estados: Record<EstadoSolicitud,string> = { PENDIENTE:"Pendiente", EN_PROCESO:"En proceso", RESUELTA:"Resuelta" };

function Gestion({ solicitud, guardar, ocupado }: { solicitud: Solicitud; guardar: (estado: EstadoSolicitud, respuesta: string) => Promise<void>; ocupado: boolean }) {
  const [estado, setEstado] = useState(solicitud.estado);
  const [respuesta, setRespuesta] = useState(solicitud.respuesta ?? "");
  return <form className="requests-form" onSubmit={e => { e.preventDefault(); void guardar(estado, respuesta.trim()); }}>
    <label>Estado<select value={estado} onChange={e => setEstado(e.target.value as EstadoSolicitud)} disabled={ocupado}>{Object.entries(estados).map(([k,v]) => <option key={k} value={k}>{v}</option>)}</select></label>
    <label>Respuesta<textarea required maxLength={3000} value={respuesta} onChange={e => setRespuesta(e.target.value)} disabled={ocupado} /></label>
    <button className="communications-hub__publish" disabled={ocupado || !respuesta.trim()}>Guardar actualización</button>
  </form>;
}

export default function SolicitudesPage() {
  const { id } = useParams();
  const consorcioId = Number(id);
  const [admin, setAdmin] = useState(false);
  const [solicitudes, setSolicitudes] = useState<Solicitud[]>([]);
  const [nombres, setNombres] = useState<Record<number,string>>({});
  const [cargando, setCargando] = useState(true);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");
  const [listo, setListo] = useState(false);
  const [titulo, setTitulo] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [categoria, setCategoria] = useState<CategoriaSolicitud>("MANTENIMIENTO");
  const [filtro, setFiltro] = useState<EstadoSolicitud | "TODAS">("TODAS");
  useEffect(() => {
    let activo = true;
    setCargando(true); setListo(false); setError(""); setAdmin(false); setSolicitudes([]); setNombres({});
    async function cargar() {
      try {
        const [consorcio, items] = await Promise.all([obtenerConsorcio(consorcioId), listarSolicitudes(consorcioId)]);
        if (!activo) return;
        const esAdmin = consorcio.rol === "ADMINISTRADOR";
        setAdmin(esAdmin); setSolicitudes(items); setListo(true);
        if (esAdmin) {
          const miembros = await listarMiembrosConsorcio(consorcioId);
          if (activo) setNombres(Object.fromEntries(miembros.map(m => [m.id, m.nombre])));
        }
      } catch (e) { if (activo) setError(e instanceof Error ? e.message : "No pudimos cargar las solicitudes."); }
      finally { if (activo) setCargando(false); }
    }
    void cargar(); return () => { activo = false; };
  }, [consorcioId]);
  async function crear() {
    if (ocupado || !titulo.trim() || !descripcion.trim()) return;
    setOcupado(true); setError("");
    try { const item = await crearSolicitud(consorcioId, { titulo: titulo.trim(), descripcion: descripcion.trim(), categoria }); setSolicitudes(prev => [item,...prev]); setTitulo(""); setDescripcion(""); setFiltro("TODAS"); }
    catch(e) { setError(e instanceof Error ? e.message : "No pudimos crear la solicitud."); }
    finally { setOcupado(false); }
  }
  async function guardar(item: Solicitud, estado: EstadoSolicitud, respuesta: string) {
    if (ocupado || !admin) return;
    setOcupado(true); setError("");
    try { const nuevo = await actualizarSolicitud(consorcioId,item.id,estado,respuesta); setSolicitudes(prev => prev.map(s => s.id === nuevo.id ? nuevo : s)); }
    catch(e) { setError(e instanceof Error ? e.message : "No pudimos actualizar la solicitud."); }
    finally { setOcupado(false); }
  }
  const visibles = solicitudes.filter(s => filtro === "TODAS" || s.estado === filtro);
  return <PageContainer><section className="communications-hub requests-hub">
    <nav className="communications-hub__nav"><Link className="communications-hub__back" to={`/consorcios/${id}`}><ArrowLeft size={18}/> Mi consorcio</Link><span className="communications-hub__brand"><BrandMark /></span></nav>
    <header className="communications-hub__header"><div className="communications-hub__header-icon"><ClipboardList size={27}/></div><div><h1>{admin ? "Solicitudes de la comunidad" : "Mis solicitudes"}</h1><p>Informá problemas y seguí su resolución.</p></div></header>
    {error && <div className="communications-hub__error" role="alert">{error}</div>}
    {cargando ? <LoadingState message="Cargando solicitudes..."/> : listo && <div className="communications-hub__layout">
      <article className="communications-hub__composer"><h2>Nueva solicitud</h2><form className="requests-form" onSubmit={e => { e.preventDefault(); void crear(); }}>
        <label>Título<input required maxLength={150} value={titulo} onChange={e => setTitulo(e.target.value)} disabled={ocupado}/></label>
        <label>Categoría<select value={categoria} onChange={e => setCategoria(e.target.value as CategoriaSolicitud)} disabled={ocupado}>{Object.entries(categorias).map(([k,v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        <label>Descripción<textarea required maxLength={3000} rows={4} value={descripcion} onChange={e => setDescripcion(e.target.value)} disabled={ocupado}/></label>
        <button className="communications-hub__publish" disabled={ocupado || !titulo.trim() || !descripcion.trim()}><Send size={17}/> Enviar solicitud</button>
      </form></article>
      <section className="communications-hub__feed"><h2>Seguimiento</h2><div className="requests-form"><label>Filtrar por estado<select value={filtro} onChange={e => setFiltro(e.target.value as EstadoSolicitud | "TODAS")}><option value="TODAS">Todas</option>{Object.entries(estados).map(([k,v]) => <option key={k} value={k}>{v}</option>)}</select></label></div>
        <div className="communications-hub__list">{visibles.length === 0 && <p>No hay solicitudes para mostrar.</p>}{visibles.map(s => <article className="communications-hub__card" key={s.id}>
          <div className="requests-meta"><small>{categorias[s.categoria]} · #{s.id}</small><span className={`requests-status requests-status--${s.estado.toLowerCase()}`}>{estados[s.estado]}</span></div>
          <h3>{s.titulo}</h3><small>{new Date(s.creado_en).toLocaleString("es-AR")}{admin && ` · ${nombres[s.usuario_id] ?? "Usuario #" + s.usuario_id}`}</small>
          <p className="requests-content">{s.descripcion}</p>{s.respuesta && <div className="requests-reply"><strong>Respuesta de administración</strong><p className="requests-content">{s.respuesta}</p></div>}
          {admin && <Gestion key={s.actualizado_en} solicitud={s} ocupado={ocupado} guardar={(estado,respuesta) => guardar(s,estado,respuesta)}/>}
        </article>)}</div>
      </section></div>}
  </section></PageContainer>;
}
