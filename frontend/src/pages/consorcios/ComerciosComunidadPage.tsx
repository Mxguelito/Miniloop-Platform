import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowRight, MapPin, Search, Store, ShoppingBag, Tag, CheckCircle2, ChevronDown, AlertCircle } from "lucide-react";
import PageContainer from "../../components/ui/PageContainer";
import LoadingState from "../../components/ui/LoadingState";
import Button from "../../components/ui/Button";
import BeneficioFidelidad from "../../components/commerce/BeneficioFidelidad";
import CatalogoExplorador from "../../components/commerce/CatalogoExplorador";
import FotoComercio from "../../components/commerce/FotoComercio";
import { configurarZonaComercial, listarComerciosComunitarios, type ComercioComunitario } from "../../services/api/comercio-comunitario";
import "../../styles/components/comercio-comunitario.css";
import "../../styles/components/mobile-workspaces.css";
import "../../styles/components/promocion-comunitaria.css";

export default function ComerciosComunidadPage() {
  const { id } = useParams();
  return <Directorio key={id} id={Number(id)} />;
}

function Directorio({ id }: { id: number }) {
  const [datos, setDatos] = useState<ComercioComunitario | null>(null);
  const [zona, setZona] = useState("");
  const [busqueda, setBusqueda] = useState("");
  const [categoria, setCategoria] = useState("");
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");
  const [editando, setEditando] = useState(false);
  const [vista, setVista] = useState<"productos" | "comercios">("productos");

  useEffect(() => {
    const controller = new AbortController();
    listarComerciosComunitarios(id, controller.signal).then(resultado => {
      if (controller.signal.aborted) return;
      setDatos(resultado);
      setZona(resultado.zona ? String(resultado.zona.id) : "");
    }).catch(err => {
      if (!controller.signal.aborted) setError(err instanceof Error ? err.message : "No pudimos cargar la comunidad.");
    }).finally(() => { if (!controller.signal.aborted) setCargando(false); });
    return () => controller.abort();
  }, [id]);

  async function guardar() {
    setGuardando(true); setError(""); setAviso("");
    try {
      const resultado = await configurarZonaComercial(id, zona ? Number(zona) : null);
      setDatos(resultado); setZona(resultado.zona ? String(resultado.zona.id) : ""); setCategoria(""); setBusqueda(""); setEditando(false);
      setAviso(resultado.zona ? "Barrio vinculado. Ya aparece en la cobertura comercial de MiniLoop." : "Directorio comunitario desactivado.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "No pudimos guardar la zona.");
    } finally { setGuardando(false); }
  }

  const comercios = datos?.comercios ?? [];
  const categorias = [...new Set(comercios.map(c => c.categoria))].sort();
  const termino = busqueda.trim().toLocaleLowerCase("es-AR");
  const visibles = comercios.filter(c => (!categoria || c.categoria === categoria) &&
    [c.nombre, c.categoria, c.direccion].some(v => v.toLocaleLowerCase("es-AR").includes(termino)));

  const vinculada = datos?.zona?.estado === "ACTIVA";
  const configurar = datos?.es_administrador && (datos.zonas_disponibles.length > 0 || datos.zona);

  return <div className="commerce-world"><PageContainer className="mobile-workspace"><section className="commerce-page comunidad-comercial">
    <header className="comunidad-comercial__hero">
      <div className="comunidad-comercial__hero-main">
        <span className="flow-icon"><Store size={25}/></span>
        <div><h1>Comprá en tu barrio</h1><p>Productos y comercios de tu comunidad.</p></div>
      </div>
      {datos && <div className="comunidad-comercial__location">
        <MapPin size={20}/><div><small>Barrio del consorcio</small><strong>{vinculada ? datos.zona?.nombre : datos.zona ? datos.zona.nombre + " · Zona inactiva" : "Sin barrio vinculado"}</strong></div>
        {vinculada && <CheckCircle2 size={20} aria-label="Zona activa"/>}
      </div>}
      <Link className="comunidad-comercial__orders" data-destination="pedidos" to="/mis-pedidos"><ShoppingBag size={18}/> Mis pedidos <ArrowRight size={16}/></Link>
    </header>
    {error && <p className="commerce-error" role="alert">{error}</p>}
    {aviso && <p className="comunidad-comercial__notice" role="status"><CheckCircle2 size={19}/>{aviso}</p>}
    {cargando && <LoadingState message="Buscando comercios de tu comunidad..."/>}
    {configurar && datos && <section className="comunidad-comercial__config">
      <button type="button" className="comunidad-comercial__config-toggle" aria-expanded={editando || !vinculada} aria-controls="config-zona-barrio" disabled={guardando} onClick={() => {
        setZona(String(datos.zona?.id ?? "")); setEditando(v => !v); setError(""); setAviso("");
      }} hidden={!vinculada}>
        <span><MapPin size={18}/> Cambiar barrio</span><ChevronDown size={18}/>
      </button>
      {(editando || !vinculada) && <form id="config-zona-barrio" onSubmit={e => { e.preventDefault(); void guardar(); }}>
        <div><h2>{vinculada ? "Configuración del barrio" : "Vinculá tu barrio"}</h2><p>Los vecinos verán los negocios de la zona elegida. No se comparte información privada del consorcio.</p></div>
        <label htmlFor="zona-comunitaria">Barrio o zona comercial</label>
        <div className="comunidad-comercial__config-row">
          <select id="zona-comunitaria" value={zona} disabled={guardando} onChange={e => setZona(e.target.value)}>
            <option value="">Sin zona comercial</option>
            {datos.zona && datos.zona.estado !== "ACTIVA" && <option disabled value={datos.zona.id}>{datos.zona.nombre} (inactiva)</option>}
            {datos.zonas_disponibles.map(z => <option value={z.id} key={z.id}>{z.nombre}</option>)}
          </select>
          <Button type="submit" disabled={guardando || zona === String(datos.zona?.id ?? "")}>{guardando ? "Guardando…" : "Guardar zona"}</Button>
        </div>
        {!datos.zonas_disponibles.length && <p>No hay zonas activas configuradas todavía.</p>}
        {vinculada && zona === "" && <p className="comunidad-comercial__warning"><AlertCircle size={17}/> Se desactivará el directorio del barrio para esta comunidad.</p>}
      </form>}
    </section>}
    {datos && (datos.zona?.estado !== "ACTIVA" ? <div className="comunidad-comercial__empty">
      <span className="flow-icon"><MapPin size={25}/></span><h2>{datos.es_administrador&&!datos.zonas_disponibles.length?"Todavía no hay zonas habilitadas":"El barrio aún no está vinculado"}</h2>
      <p>{datos.es_administrador ? (datos.zonas_disponibles.length?"Elegí una zona arriba para ver los comercios del barrio.":"La administración de MiniLoop debe habilitar una zona para poder vincularla.") : "Tu administración podrá vincular el barrio cuando esté disponible."}</p>
      <Link to="/comercios" data-destination="comercio" className="ui-button ui-button--secondary">Explorar todos los comercios</Link>
    </div> : <>
      {!!datos.promociones?.length && <section className="promociones-comunidad">
        <h2><Tag size={22}/> Beneficios del barrio</h2>
        <div className="promociones-grid">{datos.promociones.map(p => {
          const comercio = comercios.find(c => c.id === p.comercio_id);
          if (!comercio) return null;
          return <article className="promocion-tarjeta" key={p.comercio_id}>
            <small>{comercio.nombre} · Canje en el local</small>
            <h3>{p.titulo}</h3><p>{p.condiciones}</p>
            <small>Hasta el {p.hasta.split("-").reverse().join("/")} inclusive · No aplica automáticamente a pedidos online.</small>
            <BeneficioFidelidad key={`${p.comercio_id}-${p.version}`} consorcio={id} promocion={p}/>
            <Link className="ui-button ui-button--secondary" to={`/comercios/${comercio.id}`} state={{consorcioId:id}}>Ver comercio</Link>
          </article>;
        })}</div>
      </section>}
      <div className="comunidad-comercial__views" role="group" aria-label="Explorar mi barrio">
        <button type="button" aria-pressed={vista === "productos"} onClick={() => setVista("productos")}><ShoppingBag size={20}/> Productos</button>
        <button type="button" aria-pressed={vista === "comercios"} onClick={() => setVista("comercios")}><Store size={20}/> Comercios <span>{comercios.length}</span></button>
      </div>
      <div hidden={vista !== "productos"}><CatalogoExplorador key={datos.zona?.id} consorcio={id} onBrowseShops={() => setVista("comercios")}/></div>
      <div hidden={vista !== "comercios"}>
        <section className="comunidad-comercial__directory">
          <div className="comunidad-comercial__results"><h2>Comercios del barrio</h2><span>{visibles.length} {visibles.length === 1 ? "comercio" : "comercios"}</span></div>
          <div className="comunidad-comercial__filters">
            <label><Search size={18}/><input aria-label="Buscar comercio" type="search" placeholder="Nombre o categoría" value={busqueda} onChange={e=>setBusqueda(e.target.value)}/></label>
            <select aria-label="Categoría" value={categoria} onChange={e=>setCategoria(e.target.value)}><option value="">Todas las categorías</option>{categorias.map(c=><option key={c}>{c}</option>)}</select>
          </div>
          {visibles.length ? <div className="comunidad-comercial__shops">{visibles.map(c => <article className="comunidad-comercial__shop" key={c.id}>
            <FotoComercio id={c.id} nombre={c.nombre} categoria={c.categoria} version={c.foto_perfil_version}/>
            <div className="comunidad-comercial__shop-info"><small>{c.categoria}</small><h3>{c.nombre}</h3><p><MapPin size={15}/>{c.direccion}</p>
              <span className={`comunidad-comercial__estado ${c.disponibilidad_pedidos !== "RECIBIENDO_PEDIDOS" ? "comunidad-comercial__estado--pausado" : ""}`}>{c.disponibilidad_pedidos === "RECIBIENDO_PEDIDOS" ? "Recibiendo pedidos" : "Pedidos pausados"}</span></div>
            <Link to={`/comercios/${c.id}`} state={{consorcioId:id}} className="comunidad-comercial__shop-link" aria-label={`Ver tienda ${c.nombre}`}>Ver tienda <ArrowRight size={17}/></Link>
          </article>)}</div> : <div className="comunidad-comercial__empty"><Store size={28}/><h2>{comercios.length ? "No encontramos coincidencias" : "Aún no hay comercios en esta zona"}</h2><p>{comercios.length ? "Probá con otra búsqueda." : "Cuando se registren negocios activos de esta zona, aparecerán aquí."}</p></div>}
        </section>
      </div>
      <Link to="/comercios" data-destination="comercio" className="comunidad-comercial__all">Explorar otros comercios <ArrowRight size={18}/></Link>
    </>)}
    </section></PageContainer></div>;
}
