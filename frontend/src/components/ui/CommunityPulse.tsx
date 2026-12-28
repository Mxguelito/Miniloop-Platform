import { useEffect, useState, type CSSProperties } from "react";
import { Activity, ArrowDownLeft, ArrowRight, ArrowUpRight, CalendarDays, CircleHelp, RefreshCw, ShieldCheck, Wallet } from "lucide-react";
import { Link } from "react-router-dom";
import { obtenerResumenEconomico, type ResumenEconomico } from "../../services/api/economic-summary";
import { formatoPulso, movimientosPulso, recaudacionPulso } from "../../utils/pulsoComunidad";
import "../../styles/components/community-pulse.css";

type Props = { resumen: ResumenEconomico; id: number; compacto?: boolean };

export function PulsoEconomico({ resumen, id, compacto = false }: Props) {
  const movimientos = movimientosPulso(resumen);
  const recaudacion = recaudacionPulso(resumen.recaudacion);
  return <section className="community-pulse" aria-label="Pulso económico de tu comunidad">
    <header className="community-pulse__heading">
      <span className="community-pulse__emblem"><Activity size={27} aria-hidden="true"/></span>
      <div><h2>Pulso económico</h2><p>El dinero de tu comunidad, de un vistazo.</p></div>
    </header>
    {!movimientos ? <p role="status" className="community-pulse__notice"><CircleHelp size={18}/> Los importes registrados no están disponibles.</p> : <>
      <div className="community-pulse__balance" data-negative={movimientos.saldo < 0}>
        <span><Wallet size={18} aria-hidden="true"/> Saldo registrado acumulado</span>
        <strong>{formatoPulso(movimientos.saldo)}</strong>
        <small>{movimientos.saldo < 0 ? "Los gastos registrados superan los ingresos." : "Ingresos menos gastos registrados."}</small>
      </div>
      <div className="community-pulse__flows" aria-label="Comparación de ingresos y gastos acumulados">
        <div className="community-pulse__flow" data-kind="income">
          <div><span><ArrowDownLeft aria-hidden="true" size={18}/> Ingresos</span><strong>{formatoPulso(movimientos.ingresos)}</strong></div>
          <div className="community-pulse__track" aria-hidden="true"><i style={{width: movimientos.ingresoBarra + "%"}}/></div>
        </div>
        <div className="community-pulse__flow" data-kind="expense">
          <div><span><ArrowUpRight aria-hidden="true" size={18}/> Gastos</span><strong>{formatoPulso(movimientos.gastos)}</strong></div>
          <div className="community-pulse__track" aria-hidden="true"><i style={{width: movimientos.gastoBarra + "%"}}/></div>
        </div>
        {movimientos.sinMovimientos && <small>Sin movimientos registrados hasta el momento.</small>}
      </div>
    </>}
    {compacto && (recaudacion ? <div className="community-pulse__collection">
      <div className="community-pulse__collection-title"><CalendarDays size={18} aria-hidden="true"/><div><h3>Recaudación de expensas</h3><small>{recaudacion.periodo}</small></div></div>
      {recaudacion.tieneMeta ? <>
        <div className="community-pulse__collection-body">
          <div className="community-pulse__ring" style={{"--pulse-fill":recaudacion.arco+"%"} as CSSProperties} role="img" aria-label={recaudacion.porcentaje.toLocaleString("es-AR")+" por ciento recaudado"}>
            <div aria-hidden="true"><strong>{recaudacion.porcentaje.toLocaleString("es-AR",{maximumFractionDigits:2})}%</strong><small>recaudado</small></div>
          </div>
          <dl>
            <div><dt>Recaudado</dt><dd>{formatoPulso(recaudacion.recaudado)}</dd></div>
            <div><dt>Total liquidado</dt><dd>{formatoPulso(recaudacion.liquidado)}</dd></div>
            <div><dt>{recaudacion.pendiente < 0 ? "Excedente registrado" : "Pendiente"}</dt><dd>{formatoPulso(Math.abs(recaudacion.pendiente))}</dd></div>
          </dl>
        </div>
      </> : <p className="community-pulse__notice">No hay importe de expensas liquidado para este período. No corresponde calcular un porcentaje.</p>}
    </div> : <p className="community-pulse__notice"><CircleHelp size={18}/> La recaudación del período no está disponible.</p>)}
    <p className="community-pulse__note"><ShieldCheck size={16} aria-hidden="true"/> El saldo es contable; no confirma el efectivo ni el saldo bancario. No incluye los cobros propios de MiniLoop.</p>
    {compacto && <Link className="community-pulse__action" to={`/consorcios/${id}/resumen-economico`}>Ver resumen económico <ArrowRight size={19} aria-hidden="true"/></Link>}
  </section>;
}

export default function CommunityPulse({id}: {id:number}) {
  const [estado,setEstado]=useState<{tipo:"cargando"|"error"}|{tipo:"listo";datos:ResumenEconomico}>({tipo:"cargando"});
  const [intento,setIntento]=useState(0);
  useEffect(()=>{
    const ctrl=new AbortController();
    const token=localStorage.getItem("access_token");
    let vigente=true;
    const actual=()=>vigente && localStorage.getItem("access_token")===token;
    setEstado({tipo:"cargando"});
    void obtenerResumenEconomico(id,undefined,undefined,ctrl.signal,false).then(datos=>{
      if(actual())setEstado(datos && typeof datos==="object" ? {tipo:"listo",datos} : {tipo:"error"});
    }).catch(()=>{if(actual())setEstado({tipo:"error"});});
    return ()=>{vigente=false;ctrl.abort();};
  },[id,intento]);
  if(estado.tipo==="listo")return <PulsoEconomico resumen={estado.datos} id={id} compacto/>;
  return <section className="community-pulse" aria-label="Pulso económico de tu comunidad">
    <header className="community-pulse__heading"><span className="community-pulse__emblem"><Activity size={27} aria-hidden="true"/></span><div><h2>Pulso económico</h2><p>El dinero de tu comunidad, de un vistazo.</p></div></header>
    {estado.tipo==="cargando"?<p role="status" className="community-pulse__notice">Consultando movimientos registrados…</p>:<div role="alert" className="community-pulse__notice"><p>No pudimos consultar la información económica. No se muestran importes sin confirmar.</p><button className="community-pulse__retry" type="button" onClick={()=>setIntento(n=>n+1)}><RefreshCw size={16}/> Reintentar</button></div>}
  </section>;
}
