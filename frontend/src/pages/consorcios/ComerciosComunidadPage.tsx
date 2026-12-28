import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, MapPin, Search, Store, ShoppingBag, Tag } from "lucide-react";
import PageContainer from "../../components/ui/PageContainer";
import LoadingState from "../../components/ui/LoadingState";
import Button from "../../components/ui/Button";
import BeneficioFidelidad from "../../components/commerce/BeneficioFidelidad";
import CatalogoExplorador from "../../components/commerce/CatalogoExplorador";
import CommerceWorldCard from "../../components/commerce/CommerceWorldCard";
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
      setDatos(resultado); setCategoria(""); setBusqueda("");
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

  return <div className="commerce-world"><PageContainer className="mobile-workspace"><section className="commerce-page comunidad-comercial">
    <nav className="comunidad-comercial__nav">
      <Link className="flow-back" to={`/consorcios/${id}`}><ArrowLeft size={18}/> Mi consorcio</Link>
      <Link className="flow-back" data-destination="pedidos" to="/mis-pedidos"><ShoppingBag size={18}/> Mis pedidos</Link>
    </nav>
    <header className="comunidad-comercial__hero">
      <span className="flow-icon"><Store size={24}/></span>
      <div><h1>Comprá en tu barrio</h1><p>Encontrá productos y comercios de tu comunidad.</p>
      {datos?.zona?.estado === "ACTIVA" && <span className="comunidad-comercial__zona"><MapPin size={16}/> {datos.zona.nombre}</span>}</div>
    </header>
    {error && <p className="commerce-error" role="alert">{error}</p>}
    {aviso && <p role="status">{aviso}</p>}
    {cargando && <LoadingState message="Buscando comercios de tu comunidad..."/>}
    {datos?.es_administrador && (datos.zonas_disponibles.length>0||datos.zona) && <form className="comunidad-comercial__config" onSubmit={e => { e.preventDefault(); void guardar(); }}>
      <div><h2>Elegí el barrio del consorcio</h2><p>Los vecinos verán los negocios de esta zona. No se comparte información privada del consorcio.</p></div>
      <label htmlFor="zona-comunitaria">Zona</label>
      <div className="comunidad-comercial__config-row">
        <select id="zona-comunitaria" value={zona} disabled={guardando} onChange={e => setZona(e.target.value)}>
          <option value="">Sin zona comercial</option>
          {datos.zona && datos.zona.estado !== "ACTIVA" && <option disabled value={datos.zona.id}>{datos.zona.nombre} (inactiva)</option>}
          {datos.zonas_disponibles.map(z => <option value={z.id} key={z.id}>{z.nombre}</option>)}
        </select>
        <Button disabled={guardando || zona === String(datos.zona?.id ?? "")}>{guardando ? "Guardando..." : "Guardar zona"}</Button>
      </div>
      {!datos.zonas_disponibles.length && <p>No hay zonas activas configuradas todavía.</p>}
    </form>}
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
      <CatalogoExplorador key={datos.zona?.id} consorcio={id}/>
      <div className="comunidad-comercial__filters">
        <label><Search size={18}/><input aria-label="Buscar comercio" type="search" placeholder="Buscar negocio o categoría" value={busqueda} onChange={e=>setBusqueda(e.target.value)}/></label>
        <select aria-label="Categoría" value={categoria} onChange={e=>setCategoria(e.target.value)}><option value="">Todas las categorías</option>{categorias.map(c=><option key={c}>{c}</option>)}</select>
      </div>
      <div className="comunidad-comercial__results"><h2>Negocios de la zona</h2><span>{visibles.length} {visibles.length === 1 ? "comercio" : "comercios"}</span></div>
      {visibles.length ? <div className="commerce-grid">{visibles.map(c => <CommerceWorldCard key={c.id}
        id={c.id} nombre={c.nombre} categoria={c.categoria} direccion={c.direccion}
        disponibilidad={c.disponibilidad_pedidos} consorcioId={id}/>)}</div> : <div className="comunidad-comercial__empty"><Store size={28}/><h2>{comercios.length ? "No encontramos coincidencias" : "Aún no hay comercios en esta zona"}</h2><p>{comercios.length ? "Probá con otra búsqueda." : "Cuando se registren negocios activos de esta zona, aparecerán aquí."}</p></div>}
      <Link to="/comercios" data-destination="comercio" className="flow-back">Explorar otros comercios</Link>
    </>)}
    </section></PageContainer></div>;
}
