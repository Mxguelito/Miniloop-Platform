import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { BarChart3, Package, ShoppingBag, RefreshCw, CalendarDays } from "lucide-react";
import { ValoracionComercio } from "../../components/commerce/ValoracionesComercio";
import PageContainer from "../../components/ui/PageContainer";
import CommerceWorkspaceHeader from "../../components/commerce/CommerceWorkspaceHeader";
import { hoyComercial, periodoComercial, rangoComercialValido } from "../../utils/fechasComercio";
import Button from "../../components/ui/Button";
import LoadingState from "../../components/ui/LoadingState";
import { obtenerResumenComercial, type ResumenComercial } from "../../services/api/resumen-comercial";
import "../../styles/components/ventas-presenciales.css";
import "../../styles/components/resumen-comercial.css";

const moneda = (v: number | string) => Number(v).toLocaleString("es-AR", { style: "currency", currency: "ARS" });
const fechaCorta = (v: string) => v.split("-").reverse().join("/");
const medios: Record<string, string> = { EFECTIVO: "Efectivo", TRANSFERENCIA: "Transferencia", TARJETA: "Tarjeta", OTRO: "Otro" };

export default function ResumenComercialPage() {
  const { id } = useParams();
  return <Resumen key={id} id={Number(id)} />;
}

function Resumen({ id }: { id: number }) {
  const [resumen, setResumen] = useState<ResumenComercial | null>(null);
  const [desde, setDesde] = useState(()=>periodoComercial(hoyComercial(),"semana").desde);
  const [hasta, setHasta] = useState(hoyComercial);
  const [umbral, setUmbral] = useState("5");
  const [filtros, setFiltros] = useState<{ desde?: string; hasta?: string; umbral_stock: number }>({ umbral_stock: 5 });
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const ctrl = new AbortController();
    setCargando(true); setError(""); setResumen(null);
    obtenerResumenComercial(id, filtros, ctrl.signal)
      .then(r => {
        if (ctrl.signal.aborted) return;
        setResumen(r); setDesde(r.desde); setHasta(r.hasta); setUmbral(String(r.umbral_stock));
      })
      .catch(e => { if (!ctrl.signal.aborted) setError(e instanceof Error ? e.message : "No pudimos consultar el resumen."); })
      .finally(() => { if (!ctrl.signal.aborted) setCargando(false); });
    return () => ctrl.abort();
  }, [id, filtros]);

  const hoy=hoyComercial();
  const consultar=(d:string,h:string)=>{if(!rangoComercialValido(d,h,hoy)||umbral.trim()===""||!Number.isInteger(Number(umbral))||Number(umbral)<0||Number(umbral)>1000){setError("Elegí un período válido de hasta 90 días y un umbral entre 0 y 1000.");return;}setDesde(d);setHasta(h);setFiltros({desde:d,hasta:h,umbral_stock:Number(umbral)});};
  const maximo = Math.max(1, ...(resumen?.cobros_por_dia.map(d => Number(d.total)) ?? []));
  return (
    <PageContainer className="merchant-workspace">
      <section className="ventas-panel resumen-comercial merchant-console">
        <CommerceWorkspaceHeader id={id} title="Resumen comercial" description="Cobros, pedidos e inventario en un solo lugar." icon={<BarChart3 size={28}/>}/>
        <form className="ventas-card resumen-filtros" onSubmit={e => {
          e.preventDefault();
          consultar(desde,hasta);
        }}>
          <div className="resumen-periodo"><h2><CalendarDays size={20}/> Período de consulta</h2><div className="commerce-workspace-tabs">{([['hoy','Hoy'],['semana','7 días'],['mes','Este mes']] as const).map(([tipo,nombre])=>{const p=periodoComercial(hoy,tipo);return <button key={tipo} type="button" disabled={cargando} aria-pressed={resumen?.desde===p.desde&&resumen?.hasta===p.hasta} onClick={()=>consultar(p.desde,p.hasta)}>{nombre}</button>})}</div></div>
          <label>Desde<input type="date" required max={hasta||hoy} value={desde} disabled={cargando} onChange={e => setDesde(e.target.value)} /></label>
          <label>Hasta<input type="date" required max={hoy} value={hasta} min={desde || undefined} disabled={cargando} onChange={e => setHasta(e.target.value)} /></label>
          <label>Alerta de stock (unidades)<input type="number" min={0} max={1000} step={1} required value={umbral} disabled={cargando} onChange={e => setUmbral(e.target.value)} /></label>
          <Button type="submit" disabled={cargando}><RefreshCw size={17}/> Consultar</Button>
        </form>
        {cargando && <LoadingState message="Calculando actividad..." />}
        {error && <p role="alert" className="ventas-error">{error}</p>}
        {resumen && <>
          <section className="ventas-card">
            <div className="ventas-nav"><h2>Cobros presenciales</h2><Link className="commerce-action commerce-action--outline" to={`/mis-comercios/${id}/ventas`}>Ver ventas</Link></div>
            <small>{fechaCorta(resumen.desde)} al {fechaCorta(resumen.hasta)}</small>
            <div className="ventas-metrics resumen-metricas">
              <div><span>Total cobrado</span><strong>{moneda(resumen.cobros_presenciales)}</strong></div>
              <div><span>Ventas válidas</span><strong>{resumen.ventas_presenciales}</strong></div>
              <div><span>Ticket promedio</span><strong>{moneda(resumen.ticket_promedio)}</strong></div>
              <div><span>Ventas anuladas</span><strong>{resumen.ventas_anuladas}</strong></div>
            </div>
            <div className="ventas-medios">{Object.entries(resumen.por_medio).map(([m, v]) => <span key={m}>{medios[m] || m}: <b>{moneda(v)}</b></span>)}</div>
            {!resumen.ventas_presenciales && <p>No hay cobros válidos en este período.</p>}
            <small>Registro interno de dinero recibido. No representa ganancias, facturación fiscal ni conciliación bancaria.</small>
            <h3>Evolución diaria</h3>
            <div className="resumen-diario">{resumen.cobros_por_dia.map(d => <div className="resumen-dia" key={d.fecha}>
              <span>{fechaCorta(d.fecha)}</span>
              <div className="resumen-barra" aria-hidden="true"><i style={{ width: `${Number(d.total) / maximo * 100}%` }} /></div>
              <strong>{moneda(d.total)}</strong>
            </div>)}</div>
            <h3>Productos más vendidos en el local</h3>
            {resumen.productos_mas_vendidos.length === 0 && <p>Todavía no hay productos vendidos en este período.</p>}
            {resumen.productos_mas_vendidos.map(p => <div className="ventas-fila" key={p.producto_id}><div><strong>{p.nombre}</strong><small>{p.unidades} unidades vendidas</small></div><strong>{moneda(p.total)}</strong></div>)}
          </section>
          <section className="ventas-card">
            <div className="ventas-nav"><h2><ShoppingBag size={20} /> Pedidos online</h2><Link className="commerce-action commerce-action--outline" to={`/mis-comercios/${id}/pedidos`}>Ver pedidos</Link></div>
            <div className="ventas-metrics resumen-metricas">
              <div><span>Recibidos en el período</span><strong>{resumen.pedidos_creados}</strong></div>
              <div><span>Entregados</span><strong>{resumen.pedidos_entregados}</strong></div>
              <div><span>Cancelados</span><strong>{resumen.pedidos_cancelados}</strong></div>
              <div><span>Clientes atendidos</span><strong>{resumen.clientes_atendidos}</strong></div>
              <div><span>Clientes con 2 o más compras</span><strong>{resumen.clientes_recurrentes}</strong></div>
              <div><span>Importe de entregados</span><strong>{moneda(resumen.importe_pedidos_entregados)}</strong></div>
              <div><span>Por atender (actual)</span><strong>{resumen.pedidos_abiertos}</strong></div>
            </div>
            <small>Estado actual de pedidos creados dentro del período seleccionado; el importe no confirma cobros. Los pendientes incluyen todas las fechas.</small>
            <h3>Productos más pedidos online</h3>
            {resumen.productos_mas_pedidos.length===0&&<p>No hay productos de pedidos entregados en este período.</p>}
            {resumen.productos_mas_pedidos.map(p=><div className="ventas-fila" key={p.producto_id}><div><strong>{p.nombre}</strong><small>{p.unidades} unidades entregadas</small></div><strong>{moneda(p.total)}</strong></div>)}
            <small>Importes de productos en pedidos entregados, sin costo de envío. No equivalen a cobros confirmados.</small>
          </section>
          <section className="ventas-card">
            <div className="ventas-nav"><h2><Package size={20} /> Inventario actual</h2><Link className="commerce-action commerce-action--outline" to={`/mis-comercios/${id}/productos`}>Administrar productos</Link></div>
            <div className="ventas-metrics resumen-metricas">
              <div><span>Productos activos</span><strong>{resumen.productos_activos}</strong></div>
              <div><span>Agotados</span><strong className={resumen.productos_agotados ? "resumen-alerta" : ""}>{resumen.productos_agotados}</strong></div>
              <div><span>Stock bajo (hasta {resumen.umbral_stock})</span><strong>{resumen.productos_stock_bajo}</strong></div>
            </div>
            {resumen.alertas_stock.length === 0 && <p>No hay alertas con este umbral.</p>}
            {resumen.alertas_stock.map(p => <div className="ventas-fila" key={p.producto_id}><strong>{p.nombre}</strong><span className={p.stock === 0 ? "resumen-alerta" : ""}>{p.stock === 0 ? "Agotado" : `${p.stock} unidades`}</span></div>)}
            {resumen.productos_agotados + resumen.productos_stock_bajo > resumen.alertas_stock.length && <small>Se muestran las primeras 50 alertas. Consultá Productos para revisar el inventario completo.</small>}
            <small>Refleja el stock de hoy, independientemente de las fechas elegidas.</small>
          </section>
          <ValoracionComercio comercioId={id} propietario/>
        </>}
      </section>
    </PageContainer>
  );
}
