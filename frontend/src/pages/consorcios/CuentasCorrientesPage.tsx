import BrandMark from "../../components/branding/BrandMark";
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
  const detalleRef = useRef<HTMLElement>(null);
  const navegarDetalle = useRef(false);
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

  useEffect(() => {
    if (detalle && navegarDetalle.current) {
      navegarDetalle.current = false;
      detalleRef.current?.scrollIntoView({behavior:"smooth",block:"start"});
      detalleRef.current?.focus({preventScroll:true});
    }
  }, [detalle]);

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
        <div><div className="auralovi-heading-row"><h1>{datos?.es_administrador ? "Expensas y deudas" : "Mi estado de cuenta"}</h1><BrandMark /></div><p>{datos?.es_administrador ? "Revisá lo que debe cada unidad, asigná fechas y registrá pagos." : "Consultá qué pagaste, qué falta pagar y los recargos registrados."}</p></div>
      </header>
      {error && <div className="communications-hub__error" role="alert">{error}</div>}
      {cargando && <LoadingState message="Consultando cuentas corrientes..."/>}
      {aviso&&<p role="status">{aviso}</p>}
      {datos && !cargando && <>
        {datos.unidades.length === 0 ? <div className="communications-hub__card"><p>{datos.es_administrador ? "Todavía no hay unidades registradas." : "Necesitás una unidad asignada para consultar tu cuenta."}</p></div> : <>
          <section className="cuentas-overview" aria-label="Resumen de deuda">
            <div className="cuentas-total"><span>{datos.es_administrador?"Total por cobrar":"Total pendiente de pago"}</span><strong>{moneda(datos.saldo_total)}</strong><small>Expensas impagas + intereses y multas sin pagar</small>{Number(datos.saldo_total)===0&&<span className="cuentas-tag">Todo al día</span>}</div>
            <div className="cuentas-breakdown">
              <div><span>Expensas impagas</span><strong>{moneda(datos.total_pendiente)}</strong></div>
              <div><span>De ese importe, ya vencido</span><strong>{moneda(datos.total_vencido)}</strong></div>
              <div><span>Intereses y multas sin pagar</span><strong>{moneda(datos.total_recargos)}</strong></div>
              <div><span>Expensas pagadas (histórico)</span><strong>{moneda(datos.total_pagado)}</strong></div>
              {datos.es_administrador&&<div><span>Unidades con deuda</span><strong>{datos.unidades_con_deuda} de {datos.unidades.length}</strong></div>}
            </div>
          </section>
          <p className="cuentas-note">Una expensa pendiente solo se considera vencida después de su fecha límite. Los recargos no se aplican automáticamente.</p>
          </>
        }
      </>}
      {datos?.es_administrador && <GestionCobranzas id={id} unidades={datos.unidades} onCambio={()=>setVersion(v=>v+1)} onBusy={setGestionOcupada} disabled={cargando||busy||!!operacion}/>}
      {datos && !cargando && datos.unidades.length>0 && <>
          {datos.es_administrador && <section className="cuentas-panel">
            <div className="cuentas-panel-heading"><h2>Deuda por unidad</h2><span>{visibles.length} de {datos.unidades.length}</span></div>
            <div className="cuentas-filters">
              <label className="cuentas-search"><Search size={18}/><input aria-label="Buscar unidad o miembro" placeholder="Buscar unidad o vecino" type="search" value={busqueda} onChange={e => setBusqueda(e.target.value)}/></label>
              <label className="cuentas-check"><input type="checkbox" checked={soloDeuda} onChange={e => setSoloDeuda(e.target.checked)}/> Solo con deuda</label>
            </div>
            {visibles.length === 0 && <p>No hay unidades con estos filtros.</p>}
            <div className="cuentas-list">{visibles.map(u => <button className={`cuentas-unit ${unidad === u.unidad_id ? "cuentas-unit--selected" : ""}`} key={u.unidad_id} disabled={busy||gestionOcupada} onClick={() => {if(operacion&&!window.confirm("¿Descartar el cobro que estabas preparando?"))return;setOperacion(null);navegarDetalle.current=unidad!==u.unidad_id;setUnidad(unidad === u.unidad_id ? null : u.unidad_id)}} aria-expanded={unidad === u.unidad_id}>
              <span className="cuentas-unit-icon"><Building2 size={21}/></span>
              <span className="cuentas-unit-label"><strong>Unidad {u.identificador}</strong><small>{u.miembros.length ? u.miembros.join(", ") : "Sin miembros vinculados"}</small><small>{u.expensas_pendientes} {u.expensas_pendientes===1?"expensa impaga":"expensas impagas"}</small></span>
              <span className="cuentas-unit-amount"><strong>{moneda(u.saldo_total)}</strong><span className={Number(u.saldo_total) > 0 ? "cuentas-tag cuentas-tag--pending" : "cuentas-tag"}>{Number(u.saldo_total) > 0 ? "Pendiente" : "Sin saldo"}</span></span><ChevronRight size={18}/>
            </button>)}</div>
          </section>}
          {unidad !== null && <section ref={detalleRef} tabIndex={-1} className="cuentas-panel cuentas-history" aria-label="Historial de la unidad">
            {cargandoDetalle && <LoadingState message="Cargando historial..."/>}
            {errorDetalle && <p role="alert">{errorDetalle}</p>}
            {detalle && detalle.unidad_id === unidad && <>
              <div className="cuentas-panel-heading"><div><h2>Unidad {detalle.identificador}</h2><p>Saldo pendiente y movimientos</p></div><strong>{moneda(detalle.saldo_total)}</strong></div>
              <button className="communications-hub__back" disabled={busy||gestionOcupada||!!operacion} onClick={()=>void ejecutar(()=>descargarCuenta(id,unidad),false)}>Descargar estado de cuenta PDF</button>
              {detalle.expensas.length === 0 ? <p>Esta unidad todavía no tiene expensas emitidas.</p> :
                <div className="cuentas-history-list">{detalle.expensas.map(e => <article key={e.id} className="cuentas-movement">
                  <span className="cuentas-unit-icon"><Receipt size={20}/></span>
                  <div><strong>{periodo(e.mes, e.anio)}</strong><small>Vencimiento: {e.fecha_vencimiento?fecha(e.fecha_vencimiento):"Sin fecha"}</small><small>Pagado: {moneda(e.capital_pagado)} · Pendiente: {moneda(e.capital_pendiente)}</small>{e.fecha_pago&&<small>Pago completo: {fecha(e.fecha_pago)}</small>}</div>
                  <div className="cuentas-unit-amount"><strong>{moneda(e.monto)}</strong><span className={e.estado === "PAGADA" ? "cuentas-tag" : "cuentas-tag cuentas-tag--pending"}>{e.estado === "PAGADA" ? "Pagada" : e.estado === "PENDIENTE" ? "Pendiente" : e.estado}</span>{datos.es_administrador&&Number(e.capital_pendiente)>0&&<button className="cuentas-refresh" disabled={busy||gestionOcupada} onClick={()=>iniciarPago("expensas",e.id,e.capital_pendiente,`Expensa ${periodo(e.mes,e.anio)}`)}>Registrar pago recibido</button>}</div>
                </article>)}</div>}
              <h3>Intereses y multas</h3>
              {!detalle.recargos.length&&<p>No hay recargos registrados.</p>}
              {detalle.recargos.map(r=><article className="cuentas-movement" key={r.id}>
                <div><strong>{r.tipo==="INTERES"?"Interés":"Multa"} · {r.porcentaje}%</strong><small>Expensa {periodo(detalle.expensas.find(e=>e.id===r.expensa_id)?.mes??null,detalle.expensas.find(e=>e.id===r.expensa_id)?.anio??null)} · Aplicación {r.periodo}</small><small>Expensa impaga al calcular: {moneda(r.base)} · {r.motivo}</small><small>{r.anulado_en?`Anulado: ${r.motivo_anulacion}`:`Pagado: ${moneda(r.monto_pagado)}`}</small></div>
                <div className="cuentas-unit-amount"><strong>{moneda(r.monto)}</strong>{datos.es_administrador&&!r.anulado_en&&Number(r.monto)>Number(r.monto_pagado)&&<button className="cuentas-refresh" disabled={busy||gestionOcupada} onClick={()=>iniciarPago("recargos",r.id,(Number(r.monto)-Number(r.monto_pagado)).toFixed(2),`${r.tipo==="INTERES"?"Interés":"Multa"} #${r.id} · Expensa ${periodo(detalle.expensas.find(e=>e.id===r.expensa_id)?.mes??null,detalle.expensas.find(e=>e.id===r.expensa_id)?.anio??null)}`)}>Registrar pago recibido</button>}
                {datos.es_administrador&&!r.anulado_en&&Number(r.monto_pagado)===0&&<button className="cuentas-refresh" disabled={busy||gestionOcupada||!!operacion} onClick={()=>{const motivo=window.prompt("Motivo de la anulación (mínimo 5 caracteres)");if(motivo&&motivo.trim().length>=5)void ejecutar(()=>anularRecargo(id,r.id,motivo))}}>Anular</button>}</div>
              </article>)}
              <h3>Cobros registrados en cuenta corriente</h3>
              {!detalle.pagos.length&&<p>No hay cobros vinculados nuevos. Los pagos históricos completos figuran en las expensas.</p>}
              {detalle.pagos.map(p=><article className="cuentas-movement" key={p.id}><div><strong>{p.recargo_id?"Cobro de recargo":"Pago de expensa"}</strong><small>{fecha(p.fecha)} · Registro #{p.id} · {p.recargo_id ? `Recargo #${p.recargo_id}` : `Expensa #${p.expensa_id} · ${periodo(detalle.expensas.find(e=>e.id===p.expensa_id)?.mes??null,detalle.expensas.find(e=>e.id===p.expensa_id)?.anio??null)}`}</small></div><strong>{moneda(p.monto)}</strong></article>)}
              {operacion&&datos.es_administrador&&<form ref={formularioPago} className="cuentas-payment" onSubmit={e=>{e.preventDefault();if(window.confirm(`¿Confirmar cobro de ${moneda(operacion.importe)} por ${operacion.concepto}, unidad ${detalle.identificador}?`))void ejecutar(()=>registrarCobro(id,operacion.tipo,operacion.id,operacion.importe,operacion.uuid))}}>
                <h3>Registrar pago recibido</h3><p>Unidad {detalle.identificador} · {operacion.concepto}</p><small>Deuda pendiente: {moneda(operacion.saldo)}</small><label>Importe recibido ($)<input required type="number" min="0.01" max={operacion.saldo} step="0.01" disabled={busy} value={operacion.importe} onChange={e=>setOperacion({...operacion,importe:e.target.value})}/></label><button className="communications-hub__back" disabled={busy}>Confirmar pago recibido</button><button type="button" className="cuentas-refresh" disabled={busy} onClick={()=>setOperacion(null)}>Cancelar</button>
              </form>}
              {datos.es_administrador && <Link className="communications-hub__back" to={`/consorcios/${id}/expensas`}>Gestionar pagos de expensas <ChevronRight size={16}/></Link>}
              {!datos.es_administrador && <Link className="communications-hub__back" to={`/consorcios/${id}/mis-expensas`}>Ver mis expensas <ChevronRight size={16}/></Link>}
            </>}
          </section>}
      </>}
    </section>
  </PageContainer>;
}
