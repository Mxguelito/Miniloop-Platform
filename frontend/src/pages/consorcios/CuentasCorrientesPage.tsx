import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ChevronRight, Wallet, RefreshCw, Search, Building2, Receipt } from "lucide-react";
import GestionCobranzas from "../../components/ui/GestionCobranzas";
import PageContainer from "../../components/ui/PageContainer";
import LoadingState from "../../components/ui/LoadingState";
import {
  listarCuentasCorrientes, obtenerCuentaCorriente, registrarCobro, anularRecargo, descargarCuenta,
  type CuentasCorrientes as ResumenCuentas, type CuentaDetalle,
} from "../../services/api/cuentas-corrientes";
import "../../styles/components/cuentas-corrientes.css";

const moneda = (value: string) => Number(value).toLocaleString("es-AR", { style: "currency", currency: "ARS" });
const fecha = (value: string) => value.split("-").reverse().join("/");
const periodo = (mes: number | null, anio: number | null) =>
  mes && anio ? `${String(mes).padStart(2, "0")}/${anio}` : "Sin período";

export default function CuentasCorrientesPage() {
  const { id } = useParams();
  return <CuentasCorrientes key={id} id={Number(id)} />;
}

function CuentasCorrientes({ id }: { id: number }) {
  const [datos, setDatos] = useState<ResumenCuentas | null>(null);
  const [detalle, setDetalle] = useState<CuentaDetalle | null>(null);
  const [unidad, setUnidad] = useState<number | null>(null);
  const [busqueda, setBusqueda] = useState("");
  const [soloDeuda, setSoloDeuda] = useState(false);
  const [version, setVersion] = useState(0);
  const [cargando, setCargando] = useState(true);
  const [cargandoDetalle, setCargandoDetalle] = useState(false);
  const [error, setError] = useState("");
  const [errorDetalle, setErrorDetalle] = useState("");
  const [operacion,setOperacion] = useState<{tipo:"expensas"|"recargos";id:number;importe:string;saldo:string;concepto:string;uuid:string}|null>(null);
  const formularioPago = useRef<HTMLFormElement>(null);
  const [busy,setBusy] = useState(false);
  const [gestionOcupada,setGestionOcupada]=useState(false);
  const [aviso,setAviso] = useState("");
  async function ejecutar(fn:()=>Promise<unknown>,recargar=true){
    setBusy(true);setErrorDetalle("");setAviso("");
    try{await fn();setAviso("Operación completada.");if(recargar){setOperacion(null);setVersion(v=>v+1)}}
    catch(e){setErrorDetalle(e instanceof Error?e.message:"No pudimos completar la operación.")}
    finally{setBusy(false)}
  }
  function iniciarPago(tipo:"expensas"|"recargos",id:number,saldo:string,concepto:string){
    if (operacion && !window.confirm("¿Descartar el cobro que estabas preparando?")) return;
    setOperacion({tipo,id,importe:saldo,saldo,concepto,uuid:crypto.randomUUID()});setErrorDetalle("");
  }
  useEffect(() => {
    if (operacion) {
      formularioPago.current?.scrollIntoView({behavior:"smooth",block:"center"});
      formularioPago.current?.querySelector("input")?.focus({preventScroll:true});
    }
  }, [operacion?.uuid]);


  useEffect(() => {
    const controller = new AbortController();
    setCargando(true); setError(""); setDetalle(null);
    listarCuentasCorrientes(id, controller.signal).then(result => {
      if (controller.signal.aborted) return;
      setDatos(result);
      if (!result.es_administrador) setUnidad(result.unidades[0]?.unidad_id ?? null);
      else setUnidad(prev=>result.unidades.some(u=>u.unidad_id===prev)?prev:null);
    }).catch(e => {
      if (!controller.signal.aborted) {setDatos(null);setUnidad(null);setError(e instanceof Error ? e.message : "No pudimos cargar las cuentas.");}
    }).finally(() => { if (!controller.signal.aborted) setCargando(false); });
    return () => controller.abort();
  }, [id, version]);

  useEffect(() => {
    setDetalle(null); setErrorDetalle(""); setCargandoDetalle(false);
    if (unidad === null) return;
    const controller = new AbortController();
    setCargandoDetalle(true);
    obtenerCuentaCorriente(id, unidad, controller.signal).then(result => {
      if (!controller.signal.aborted) setDetalle(result);
    }).catch(e => {
      if (!controller.signal.aborted) setErrorDetalle(e instanceof Error ? e.message : "No pudimos cargar el historial.");
    }).finally(() => { if (!controller.signal.aborted) setCargandoDetalle(false); });
    return () => controller.abort();
  }, [id, unidad, version]);

  const visibles = datos?.unidades.filter(u =>
    (!soloDeuda || Number(u.saldo_total) > 0)
    && [u.identificador, ...u.miembros].join(" ").toLocaleLowerCase("es-AR").includes(busqueda.trim().toLocaleLowerCase("es-AR"))
  ) ?? [];

  return <PageContainer>
    <section className="communications-hub cuentas-hub">
      <nav className="communications-hub__nav">
        <Link className="communications-hub__back" to={`/consorcios/${id}`}><ArrowLeft size={18}/> Mi consorcio</Link>
        <button className="cuentas-refresh" onClick={() => setVersion(v => v + 1)} disabled={cargando||busy||gestionOcupada||!!operacion}><RefreshCw size={16}/> Actualizar</button>
      </nav>
      <header className="communications-hub__header">
        <div className="communications-hub__header-icon"><Wallet size={28}/></div>
        <div><h1>{datos?.es_administrador ? "Cuentas corrientes" : "Cuenta corriente"}</h1><p>Saldo acumulado e historial de expensas por unidad.</p></div>
      </header>
      {error && <div className="communications-hub__error" role="alert">{error}</div>}
      {cargando && <LoadingState message="Consultando cuentas corrientes..."/>}
      {datos?.es_administrador && <GestionCobranzas id={id} unidades={datos.unidades} onCambio={()=>setVersion(v=>v+1)} onBusy={setGestionOcupada} disabled={cargando||busy||!!operacion}/>}
      {aviso&&<p role="status">{aviso}</p>}
      {datos && !cargando && <>
        {datos.unidades.length === 0 ? <div className="communications-hub__card"><p>{datos.es_administrador ? "Todavía no hay unidades registradas." : "Necesitás una unidad asignada para consultar tu cuenta."}</p></div> : <>
          <div className="cuentas-metrics">
            <article className="cuentas-metric cuentas-metric--primary"><span>Capital pendiente</span><strong>{moneda(datos.total_pendiente)}</strong><small>Expensas emitidas aún no pagadas</small></article>
            <article className="cuentas-metric"><span>Capital pagado</span><strong>{moneda(datos.total_pagado)}</strong><small>Expensas registradas como pagadas</small></article>
            {datos.es_administrador && <article className="cuentas-metric"><span>Unidades con deuda</span><strong>{datos.unidades_con_deuda} <small>de {datos.unidades.length}</small></strong><small>Saldo pendiente mayor a cero</small></article>}
          </div>
          <div className="cuentas-metrics"><article className="cuentas-metric"><span>Capital vencido</span><strong>{moneda(datos.total_vencido)}</strong></article><article className="cuentas-metric"><span>Recargos pendientes</span><strong>{moneda(datos.total_recargos)}</strong></article><article className="cuentas-metric cuentas-metric--primary"><span>Saldo total</span><strong>{moneda(datos.saldo_total)}</strong></article></div>
          <p className="cuentas-note">Las expensas sin vencimiento registrado no se consideran vencidas. Los recargos se muestran separados del capital.</p>
          {datos.es_administrador && <section className="cuentas-panel">
            <div className="cuentas-panel-heading"><h2>Unidades</h2><span>{visibles.length} de {datos.unidades.length}</span></div>
            <div className="cuentas-filters">
              <label className="cuentas-search"><Search size={18}/><input aria-label="Buscar unidad o miembro" placeholder="Buscar unidad o miembro" type="search" value={busqueda} onChange={e => setBusqueda(e.target.value)}/></label>
              <label className="cuentas-check"><input type="checkbox" checked={soloDeuda} onChange={e => setSoloDeuda(e.target.checked)}/> Solo con deuda</label>
            </div>
            {visibles.length === 0 && <p>No hay unidades que coincidan con la búsqueda.</p>}
            <div className="cuentas-list">{visibles.map(u => <button className={`cuentas-unit ${unidad === u.unidad_id ? "cuentas-unit--selected" : ""}`} key={u.unidad_id} disabled={busy||gestionOcupada} onClick={() => {if(operacion&&!window.confirm("¿Descartar el cobro que estabas preparando?"))return;setOperacion(null);setUnidad(unidad === u.unidad_id ? null : u.unidad_id)}} aria-expanded={unidad === u.unidad_id}>
              <span className="cuentas-unit-icon"><Building2 size={21}/></span>
              <span className="cuentas-unit-label"><strong>Unidad {u.identificador}</strong><small>{u.miembros.length ? u.miembros.join(", ") : "Sin miembros vinculados"}</small><small>{u.expensas_pendientes} expensa(s) pendiente(s)</small></span>
              <span className="cuentas-unit-amount"><strong>{moneda(u.saldo_total)}</strong><span className={Number(u.saldo_total) > 0 ? "cuentas-tag cuentas-tag--pending" : "cuentas-tag"}>{Number(u.saldo_total) > 0 ? "Pendiente" : "Sin saldo"}</span></span><ChevronRight size={18}/>
            </button>)}</div>
          </section>}
          {unidad !== null && <section className="cuentas-panel cuentas-history" aria-label="Historial de la unidad">
            {cargandoDetalle && <LoadingState message="Cargando historial..."/>}
            {errorDetalle && <p role="alert">{errorDetalle}</p>}
            {detalle && detalle.unidad_id === unidad && <>
              <div className="cuentas-panel-heading"><div><h2>Unidad {detalle.identificador}</h2><p>Historial de expensas y recargos</p></div><strong>{moneda(detalle.saldo_total)}</strong></div>
              <button className="communications-hub__back" disabled={busy||gestionOcupada||!!operacion} onClick={()=>void ejecutar(()=>descargarCuenta(id,unidad),false)}>Descargar estado de cuenta PDF</button>
              {detalle.expensas.length === 0 ? <p>Esta unidad todavía no tiene expensas emitidas.</p> :
                <div className="cuentas-history-list">{detalle.expensas.map(e => <article key={e.id} className="cuentas-movement">
                  <span className="cuentas-unit-icon"><Receipt size={20}/></span>
                  <div><strong>{periodo(e.mes, e.anio)}</strong><small>Vencimiento: {e.fecha_vencimiento?fecha(e.fecha_vencimiento):"Sin fecha"}</small><small>Pagado: {moneda(e.capital_pagado)} · Pendiente: {moneda(e.capital_pendiente)}</small>{e.fecha_pago&&<small>Pago completo: {fecha(e.fecha_pago)}</small>}</div>
                  <div className="cuentas-unit-amount"><strong>{moneda(e.monto)}</strong><span className={e.estado === "PAGADA" ? "cuentas-tag" : "cuentas-tag cuentas-tag--pending"}>{e.estado === "PAGADA" ? "Pagada" : e.estado === "PENDIENTE" ? "Pendiente" : e.estado}</span>{datos.es_administrador&&Number(e.capital_pendiente)>0&&<button className="cuentas-refresh" disabled={busy||gestionOcupada} onClick={()=>iniciarPago("expensas",e.id,e.capital_pendiente,`Expensa ${periodo(e.mes,e.anio)}`)}>Registrar cobro</button>}</div>
                </article>)}</div>}
              <h3>Intereses y multas</h3>
              {!detalle.recargos.length&&<p>No hay recargos registrados.</p>}
              {detalle.recargos.map(r=><article className="cuentas-movement" key={r.id}>
                <div><strong>{r.tipo==="INTERES"?"Interés":"Multa"} · {r.porcentaje}%</strong><small>Expensa {periodo(detalle.expensas.find(e=>e.id===r.expensa_id)?.mes??null,detalle.expensas.find(e=>e.id===r.expensa_id)?.anio??null)} · Aplicación {r.periodo}</small><small>Base {moneda(r.base)} · {r.motivo}</small><small>{r.anulado_en?`Anulado: ${r.motivo_anulacion}`:`Pagado: ${moneda(r.monto_pagado)}`}</small></div>
                <div className="cuentas-unit-amount"><strong>{moneda(r.monto)}</strong>{datos.es_administrador&&!r.anulado_en&&Number(r.monto)>Number(r.monto_pagado)&&<button className="cuentas-refresh" disabled={busy||gestionOcupada} onClick={()=>iniciarPago("recargos",r.id,(Number(r.monto)-Number(r.monto_pagado)).toFixed(2),`${r.tipo==="INTERES"?"Interés":"Multa"} #${r.id} · Expensa ${periodo(detalle.expensas.find(e=>e.id===r.expensa_id)?.mes??null,detalle.expensas.find(e=>e.id===r.expensa_id)?.anio??null)}`)}>Registrar cobro</button>}
                {datos.es_administrador&&!r.anulado_en&&Number(r.monto_pagado)===0&&<button className="cuentas-refresh" disabled={busy||gestionOcupada||!!operacion} onClick={()=>{const motivo=window.prompt("Motivo de la anulación (mínimo 5 caracteres)");if(motivo&&motivo.trim().length>=5)void ejecutar(()=>anularRecargo(id,r.id,motivo))}}>Anular</button>}</div>
              </article>)}
              <h3>Cobros registrados en cuenta corriente</h3>
              {!detalle.pagos.length&&<p>No hay cobros vinculados nuevos. Los pagos históricos completos figuran en las expensas.</p>}
              {detalle.pagos.map(p=><article className="cuentas-movement" key={p.id}><div><strong>{p.recargo_id?"Cobro de recargo":"Cobro de capital"}</strong><small>{fecha(p.fecha)} · Registro #{p.id} · {p.recargo_id ? `Recargo #${p.recargo_id}` : `Expensa #${p.expensa_id} · ${periodo(detalle.expensas.find(e=>e.id===p.expensa_id)?.mes??null,detalle.expensas.find(e=>e.id===p.expensa_id)?.anio??null)}`}</small></div><strong>{moneda(p.monto)}</strong></article>)}
              {operacion&&datos.es_administrador&&<form ref={formularioPago} className="cuentas-payment" onSubmit={e=>{e.preventDefault();if(window.confirm(`¿Confirmar cobro de ${moneda(operacion.importe)} por ${operacion.concepto}, unidad ${detalle.identificador}?`))void ejecutar(()=>registrarCobro(id,operacion.tipo,operacion.id,operacion.importe,operacion.uuid))}}>
                <h3>Registrar cobro</h3><p>Unidad {detalle.identificador} · {operacion.concepto}</p><small>Saldo disponible: {moneda(operacion.saldo)}</small><label>Importe recibido ($)<input required type="number" min="0.01" max={operacion.saldo} step="0.01" disabled={busy} value={operacion.importe} onChange={e=>setOperacion({...operacion,importe:e.target.value})}/></label><button className="communications-hub__back" disabled={busy}>Confirmar cobro</button><button type="button" className="cuentas-refresh" disabled={busy} onClick={()=>setOperacion(null)}>Cancelar</button>
              </form>}
              {datos.es_administrador && <Link className="communications-hub__back" to={`/consorcios/${id}/expensas`}>Gestionar pagos de expensas <ChevronRight size={16}/></Link>}
              {!datos.es_administrador && <Link className="communications-hub__back" to={`/consorcios/${id}/mis-expensas`}>Ver mis expensas <ChevronRight size={16}/></Link>}
            </>}
          </section>}
        </>}
      </>}
    </section>
  </PageContainer>;
}
