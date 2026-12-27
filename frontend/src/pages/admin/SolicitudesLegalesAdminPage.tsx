import { useEffect, useRef, useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight, ClipboardCheck, ClipboardList, FlaskConical, RefreshCw, ShieldCheck, X } from "lucide-react";
import PageContainer from "../../components/ui/PageContainer";
import { cambiarSolicitudLegal, listarSolicitudesLegales, obtenerSolicitudLegal, pilotoLegalDisponible } from "../../services/api/solicitudes-legales";
import type { EstadoSolicitud, SolicitudDetalle, SolicitudResumen } from "../../services/api/solicitudes-legales";
import { ESTADOS_SOLICITUD, siguienteEstado, TIPOS_SOLICITUD } from "../../utils/solicitudesLegales";
import { fecha, OwnerHeader } from "./PlatformShared";
import "../../styles/components/control-plataforma.css";
import "../../styles/components/solicitudes-legales-admin.css";

const filtros = [["", "Todas"], ...Object.entries(ESTADOS_SOLICITUD)] as [EstadoSolicitud | "", string][];

function Estado({estado}: {estado: EstadoSolicitud}) {
  return <span className="legal-admin-state" data-estado={estado}><span aria-hidden="true"/>{ESTADOS_SOLICITUD[estado]}</span>;
}

export default function SolicitudesLegalesAdminPage() {
  const [disponible, setDisponible] = useState<boolean | null>(null);
  const [filtro, setFiltro] = useState<EstadoSolicitud | "">("");
  const [cursores, setCursores] = useState<(number | null)[]>([null]);
  const cursor = cursores[cursores.length-1];
  const [siguiente, setSiguiente] = useState<number | null>(null);
  const [revision, setRevision] = useState(0);
  const [items, setItems] = useState<SolicitudResumen[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [seleccion, setSeleccion] = useState<number | null>(null);
  const [detalle, setDetalle] = useState<SolicitudDetalle | null>(null);
  const [errorDetalle, setErrorDetalle] = useState("");
  const [cargandoDetalle, setCargandoDetalle] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [confirmarCierre, setConfirmarCierre] = useState(false);
  const [aviso, setAviso] = useState("");
  const [errorAccion, setErrorAccion] = useState("");
  const panelDetalle = useRef<HTMLElement | null>(null);
  const mutacion = useRef<AbortController | null>(null);

  useEffect(() => {
    const ctrl = new AbortController();
    setDisponible(null);
    pilotoLegalDisponible(ctrl.signal).then(ok => {if (!ctrl.signal.aborted) setDisponible(ok);})
      .catch(() => {if (!ctrl.signal.aborted) setDisponible(false);});
    return () => ctrl.abort();
  }, []);

  useEffect(() => {
    if (disponible !== true) return;
    const ctrl = new AbortController();
    setCargando(true); setError(""); setItems([]); setSiguiente(null);
    listarSolicitudesLegales(filtro, cursor, ctrl.signal).then(r => {
      if (!ctrl.signal.aborted) { setItems(r.items); setSiguiente(r.siguiente); }
    }).catch(e => {if (!ctrl.signal.aborted) setError(e instanceof Error ? e.message : "No pudimos cargar las solicitudes.");})
      .finally(() => {if (!ctrl.signal.aborted) setCargando(false);});
    return () => ctrl.abort();
  }, [disponible, filtro, cursor, revision]);

  useEffect(() => {
    setDetalle(null); setErrorDetalle(""); setConfirmarCierre(false);
    if (seleccion === null) {setCargandoDetalle(false); return;}
    const ctrl = new AbortController();
    setCargandoDetalle(true);
    panelDetalle.current?.focus({preventScroll: true});
    panelDetalle.current?.scrollIntoView({block: "start"});
    obtenerSolicitudLegal(seleccion, ctrl.signal).then(r => {
      if (!ctrl.signal.aborted) setDetalle(r);
    }).catch(e => {if (!ctrl.signal.aborted) setErrorDetalle(e instanceof Error ? e.message : "No pudimos consultar la solicitud.");})
      .finally(() => {if (!ctrl.signal.aborted) setCargandoDetalle(false);});
    return () => ctrl.abort();
  }, [seleccion]);

  useEffect(() => () => {mutacion.current?.abort();}, []);

  function cerrarDetalle() {
    setSeleccion(null); setDetalle(null); setConfirmarCierre(false); setErrorDetalle("");
  }
  function recargar() {
    cerrarDetalle(); setCursores([null]); setRevision(n=>n+1); setCargando(true);
  }

  async function avanzar() {
    if (!detalle || mutacion.current) return;
    const proximo = siguienteEstado(detalle.estado);
    if (!proximo) return;
    if (proximo === "CERRADA" && !confirmarCierre) {setConfirmarCierre(true); return;}
    const ctrl = new AbortController();
    mutacion.current = ctrl;
    setGuardando(true); setErrorDetalle(""); setAviso(""); setErrorAccion("");
    try {
      const r = await cambiarSolicitudLegal(detalle.id, detalle.estado, proximo, ctrl.signal);
      if (!ctrl.signal.aborted) {
        setAviso(`Solicitud de prueba #${r.id}: ${ESTADOS_SOLICITUD[r.estado]}.`);
        recargar();
      }
    } catch {
      if (!ctrl.signal.aborted) {
        setAviso(""); recargar();
        setErrorAccion("No pudimos confirmar el cambio. Consultá el estado actualizado antes de volver a intentarlo.");
      }
    } finally {
      if (!ctrl.signal.aborted) setGuardando(false);
      if (mutacion.current === ctrl) mutacion.current = null;
    }
  }

  return <div className="platform-control"><PageContainer className="platform-container">
    <OwnerHeader titulo="Solicitudes legales" descripcion="Bandeja de atención y revisión de solicitudes ficticias." actual="legal"/>
    <section className="platform-panel legal-admin-panel">
      <header className="legal-admin-heading"><span className="legal-admin-icon"><ShieldCheck size={26}/></span><div><h2>Centro de atención</h2><p>Acceso reservado a Super Admin.</p></div><span className="legal-admin-pilot"><FlaskConical size={15}/> Piloto</span></header>
      {disponible === null ? <p role="status">Verificando disponibilidad…</p> : !disponible ? <div className="legal-admin-empty">
        <ClipboardList size={32}/><h3>Canal de prueba no disponible</h3><p>El piloto permanece desactivado en producción. No se reciben solicitudes reales desde esta bandeja.</p>
      </div> : <>
        <div className="legal-admin-notice"><FlaskConical size={18}/><span>No ingreses ni proceses datos reales. Cerrar una solicitud solo modifica su estado de prueba.</span></div>
        <div className="legal-admin-toolbar">
          <div className="legal-admin-filters" aria-label="Filtrar por estado">{filtros.map(([value,label])=>
            <button key={value} type="button" aria-pressed={filtro===value} disabled={guardando} onClick={()=>{if(filtro!==value){cerrarDetalle();setFiltro(value);setCursores([null]);setCargando(true);}}}>{label}</button>)}</div>
          <button type="button" className="legal-admin-secondary" onClick={recargar} disabled={cargando||guardando}><RefreshCw size={17}/> Actualizar</button>
        </div>
        {aviso&&<p className="legal-admin-success" role="status"><ClipboardCheck size={20}/>{aviso}</p>}
        {error&&<p className="platform-error" role="alert">{error}</p>}
        {errorAccion&&<p className="platform-error" role="alert">{errorAccion}</p>}
        {seleccion !== null && <section ref={panelDetalle} tabIndex={-1} className="legal-admin-detail" aria-label="Detalle de la solicitud">
          <div className="legal-admin-detail-header"><h3>Solicitud #{seleccion}</h3>
            <button type="button" className="legal-admin-secondary" aria-label="Cerrar detalle" disabled={guardando} onClick={cerrarDetalle}><X size={18}/> Cerrar</button>
          </div>
          {cargandoDetalle?<p role="status">Consultando detalle…</p>:errorDetalle?<p className="platform-error" role="alert">{errorDetalle}</p>:detalle&&<>
            <div className="legal-admin-detail-meta"><strong>{TIPOS_SOLICITUD[detalle.tipo]}</strong><Estado estado={detalle.estado}/></div>
            <dl><div><dt>Referencia</dt><dd className="legal-admin-ref">{detalle.referencia}</dd></div>
            <div><dt>Contacto ficticio</dt><dd>{detalle.contacto}</dd></div>
            <div><dt>Registrada</dt><dd>{fecha(detalle.creado_en)}</dd></div>
            <div><dt>Última actualización</dt><dd>{fecha(detalle.actualizado_en)}</dd></div></dl>
            <h4>Descripción</h4><p className="legal-admin-message">{detalle.detalle}</p>
            {confirmarCierre && <div className="legal-admin-notice" role="status">¿Confirmás cerrar esta simulación? No elimina datos ni cancela suscripciones.</div>}
            {siguienteEstado(detalle.estado)&&<div className="legal-admin-actions">
              {confirmarCierre&&<button type="button" className="legal-admin-secondary" disabled={guardando} onClick={()=>setConfirmarCierre(false)}>Volver</button>}
              <button type="button" className="legal-admin-primary" disabled={guardando} onClick={avanzar}>{guardando?"Guardando…":detalle.estado==="RECIBIDA"?"Empezar revisión":confirmarCierre?"Confirmar cierre de prueba":"Cerrar solicitud de prueba"}<ArrowRight size={18}/></button>
            </div>}
          </>}
        </section>}
        {cargando?<p role="status">Consultando solicitudes…</p>:!error&&items.length===0?<div className="legal-admin-empty"><ClipboardList size={32}/><h3>No hay solicitudes para este filtro</h3><p>Las solicitudes ficticias registradas aparecerán acá.</p></div>:
          <ul className="legal-admin-list">{items.map(item=><li key={item.id}>
            <div className="legal-admin-card-top"><div><span>Solicitud #{item.id}</span><h3>{TIPOS_SOLICITUD[item.tipo]}</h3></div><Estado estado={item.estado}/></div>
            <p className="legal-admin-ref">{item.referencia}</p><time dateTime={item.creado_en}>{fecha(item.creado_en)}</time>
            <button type="button" className="legal-admin-secondary" disabled={guardando||seleccion===item.id} onClick={()=>{setDetalle(null);setErrorDetalle("");setSeleccion(item.id);}}>{seleccion===item.id?"Detalle abierto":"Ver detalle"}<ArrowRight size={17}/></button>
          </li>)}</ul>}
        <div className="legal-admin-pagination">
          <button className="legal-admin-secondary" disabled={cargando||guardando||cursores.length===1} onClick={()=>{cerrarDetalle();setCursores(c=>c.slice(0,-1));setCargando(true);}}><ChevronLeft size={17}/> Anterior</button>
          <span>Página {cursores.length}</span>
          <button className="legal-admin-secondary" disabled={cargando||guardando||siguiente===null} onClick={()=>{if(siguiente!==null){cerrarDetalle();setCursores(c=>[...c,siguiente]);setCargando(true);}}}>Siguiente <ChevronRight size={17}/></button>
        </div>
      </>}
    </section>
  </PageContainer></div>;
}
