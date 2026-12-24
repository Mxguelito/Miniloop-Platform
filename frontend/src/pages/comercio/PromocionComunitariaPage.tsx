import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Tag } from "lucide-react";
import PageContainer from "../../components/ui/PageContainer";
import Button from "../../components/ui/Button";
import ValidarBeneficio from "../../components/commerce/ValidarBeneficio";
import LoadingState from "../../components/ui/LoadingState";
import { obtenerPromocion, publicarPromocion, pausarPromocion, type PromocionComunitaria, type PromocionCreate } from "../../services/api/promocion-comunitaria";
import "../../styles/components/ventas-presenciales.css";
import "../../styles/components/promocion-comunitaria.css";

function hoyLocal() {
  const partes = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Argentina/Buenos_Aires", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
  return ["year", "month", "day"].map(tipo => partes.find(p => p.type === tipo)?.value).join("-");
}

export default function PromocionComunitariaPage() {
  const { id } = useParams();
  return <Editor key={id} id={Number(id)} />;
}

function Editor({ id }: { id: number }) {
  const [promocion, setPromocion] = useState<PromocionComunitaria | null>(null);
  const [datos, setDatos] = useState<PromocionCreate>({ titulo: "", condiciones: "", desde: hoyLocal(), hasta: hoyLocal(), minimo_pedidos: 0 });
  const [cargando, setCargando] = useState(true);
  const [disponible, setDisponible] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");

  useEffect(() => {
    const ctrl = new AbortController();
    obtenerPromocion(id, ctrl.signal).then(r => {
      if (ctrl.signal.aborted) return;
      setPromocion(r);
      if (r) setDatos({ titulo: r.titulo, condiciones: r.condiciones, desde: r.desde, hasta: r.hasta, minimo_pedidos: r.minimo_pedidos });
      setDisponible(true);
    }).catch(e => { if (!ctrl.signal.aborted) setError(e instanceof Error ? e.message : "No pudimos consultar la promoción."); })
      .finally(() => { if (!ctrl.signal.aborted) setCargando(false); });
    return () => ctrl.abort();
  }, [id]);

  const cambiar = <K extends keyof PromocionCreate>(campo: K, valor: PromocionCreate[K]) => setDatos(d => ({ ...d, [campo]: valor }));

  async function guardar(pausar = false) {
    if (guardando) return;
    if (!pausar && !window.confirm("¿Publicar esta oferta en la comunidad? Confirmá que podés respetar las condiciones y fechas indicadas. Si modificás la oferta, los códigos anteriores dejarán de ser válidos.")) return;
    setGuardando(true); setError(""); setAviso("");
    try {
      const r = pausar ? await pausarPromocion(id) : await publicarPromocion(id, datos);
      setPromocion(r);
      if (r) setDatos({ titulo: r.titulo, condiciones: r.condiciones, desde: r.desde, hasta: r.hasta, minimo_pedidos: r.minimo_pedidos });
      setAviso(pausar ? "Promoción pausada." : "Promoción guardada. Será visible en tu zona durante la vigencia indicada, si el comercio y la zona están activos.");
    } catch (e) { setError(e instanceof Error ? e.message : "No pudimos guardar la promoción."); }
    finally { setGuardando(false); }
  }

  const hoy = hoyLocal();
  const estado = !promocion ? "Sin publicación" : !promocion.publicada ? "Pausada" : promocion.hasta < hoy ? "Vencida" : promocion.desde > hoy ? "Programada" : "Publicada";
  return <PageContainer><section className="ventas-panel">
    <Link className="back-link" to={`/mis-comercios/${id}`}><ArrowLeft size={18}/> Mi comercio</Link>
    <header className="ventas-hero"><Tag size={30}/><div><h1>Promoción comunitaria</h1><p>Invitá a los vecinos de tu zona a conocer tu negocio.</p></div></header>
    {error && <p className="ventas-error" role="alert">{error}</p>}
    {aviso && <p role="status">{aviso}</p>}
    {cargando && <LoadingState message="Cargando promoción..."/>}
    {disponible && <form className="ventas-card promocion-editor" onSubmit={e => {e.preventDefault(); void guardar();}}>
      <div className="ventas-nav"><h2>Tu oferta del barrio</h2><span className="promocion-estado">{estado}</span></div>
      <p>Podés publicar una oferta a la vez. Se canjea directamente en el local; no modifica precios ni importes de ventas presenciales o pedidos online. Si ofrecés un descuento, no registres como cobrado un monto mayor al recibido.</p>
      <label>Título de la oferta<input required minLength={5} maxLength={100} value={datos.titulo} disabled={guardando} onChange={e=>cambiar("titulo",e.target.value)} placeholder="Ej.: Regalo con tu compra de pan"/></label>
      <label>Beneficio y condiciones<textarea required minLength={10} maxLength={500} rows={4} value={datos.condiciones} disabled={guardando} onChange={e=>cambiar("condiciones",e.target.value)} placeholder="Indicá productos incluidos, exclusiones, horarios y cómo acceder al beneficio."/></label>
      <div className="promocion-fechas">
        <label>Desde<input type="date" required value={datos.desde} disabled={guardando} onChange={e=>cambiar("desde",e.target.value)}/></label>
        <label>Hasta (inclusive)<input type="date" required min={datos.desde > hoy ? datos.desde : hoy} value={datos.hasta} disabled={guardando} onChange={e=>cambiar("hasta",e.target.value)}/></label>
      </div>
      <label>¿Para quién es el beneficio?
        <select value={datos.minimo_pedidos} disabled={guardando} onChange={e=>cambiar("minimo_pedidos",Number(e.target.value))}>
          <option value={0}>Todos los vecinos</option>
          {Array.from({length:20},(_,i)=>i+1).map(n=><option key={n} value={n}>{n} {n===1 ? "pedido entregado" : "pedidos entregados"} en MiniLoop</option>)}
        </select>
      </label>
      {datos.minimo_pedidos > 0 && <small>Beneficio de fidelidad: un código de uso único por cliente y publicación. Cuenta solo pedidos entregados de este negocio, no ventas presenciales ni pagos. Editar las condiciones crea una nueva versión e invalida los códigos anteriores.</small>}
      <small>Vigencia máxima de 90 días. No solicites datos de expensas, domicilio personal ni padrón de vecinos.</small>
      <Button type="submit" disabled={guardando}>{guardando ? "Guardando..." : promocion?.publicada ? "Actualizar publicación" : "Publicar promoción"}</Button>
      {promocion?.publicada && <Button type="button" variant="secondary" disabled={guardando} onClick={()=>void guardar(true)}>Pausar promoción</Button>}
    </form>}
    {disponible && <ValidarBeneficio id={id}/>}
  </section></PageContainer>;
}
