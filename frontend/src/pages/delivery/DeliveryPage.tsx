import BrandMark from "../../components/branding/BrandMark";
import delivery3d from "../../assets/dashboard/delivery-3d.webp";
import { useCallback, useEffect, useRef, useState } from "react";
import { MapPin, RefreshCw, Bike, Package, Wallet, ArrowLeft, CheckCircle2, Power, Store, ChevronDown, AlertTriangle, Clock, Star, Radio, Flame, Orbit, Sparkles } from "lucide-react";
import "../../styles/components/delivery-operacion.css";
import "../../styles/components/mobile-workspaces.css";
import "../../styles/components/delivery-workspace.css";
import ConfirmationDialog, { useConfirmation } from "../../components/ui/ConfirmationDialog";
import { etapaRepartidor, hitosPulso, pulsoEntrega, trayectoriaPulso, estadoRepartidor, esDevolucionEnCamino, puedeMostrarRetiro, identidadEntrega } from "../../utils/jornadaDelivery";
import { monedaPedido } from "../../components/orders/OrderReceipt";
import { useNavigate } from "react-router-dom";

import {
  obtenerMiPerfilRepartidor,
  iniciarJornadaDelivery,
  terminarJornadaDelivery,
  listarEntregasDisponibles,
  aceptarEntrega,
  obtenerEntregaActiva,
  llegarAlComercio,
  obtenerCodigoLlegada,
  obtenerCodigoRetiro,
  iniciarCaminoEntrega,
  llegarAlCliente,
  confirmarCodigoFinal,
  liberarEntrega,
  extenderLlegadaEntrega,
  crearIncidenciaEntrega,
  iniciarDevolucionEntrega,
  llegarDevolucionComercio,
  obtenerCodigoDevolucion,
  obtenerEstadisticasRepartidor,
  obtenerMisGanancias,
  type Repartidor,
  type EntregaDisponible,
  type EntregaActiva,
  type EstadisticasRepartidor,
  type GananciaRepartidor,
} from "../../services/api";

import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import EmptyState from "../../components/ui/EmptyState";
import LoadingState from "../../components/ui/LoadingState";
import PageContainer from "../../components/ui/PageContainer";
import PageHeader from "../../components/ui/PageHeader";

function DeliveryPage() {
  const navigate = useNavigate();
  const confirmation=useConfirmation();
  const [aviso,setAviso]=useState("");
  const [pulsoFinalizado,setPulsoFinalizado]=useState(false);
  const [ultimaConsulta,setUltimaConsulta]=useState<Date|null>(null);
  const [errorSync,setErrorSync]=useState(false);
  const [actualizandoActiva,setActualizandoActiva]=useState(false);
  const identidad=useRef("");

  const [cargando, setCargando] = useState(true);
  const [revisionPerfil,setRevisionPerfil]=useState(0);
  const [errorEstadisticas,setErrorEstadisticas]=useState("");
  const [procesando, setProcesando] = useState(false);
  const [buscandoEntregas,setBuscandoEntregas]=useState(false);
  const [errorDisponibles,setErrorDisponibles]=useState("");
  const [consultaEntregas,setConsultaEntregas]=useState(0);

  const [repartidor, setRepartidor] =
    useState<Repartidor | null>(null);

  const [entregasDisponibles, setEntregasDisponibles] =
    useState<EntregaDisponible[]>([]);

  const [entregaActiva, guardarEntregaActiva] =
    useState<EntregaActiva | null>(null);

  const [estadisticas, setEstadisticas] =
    useState<EstadisticasRepartidor | null>(null);

  const [ganancias, setGanancias] =
    useState<GananciaRepartidor[]>([]);

  const [codigoLlegada, setCodigoLlegada] =
    useState<string | null>(null);

  const [codigoRetiro, setCodigoRetiro] =
    useState<string | null>(null);

  const [codigoDevolucion, setCodigoDevolucion] =
    useState<string | null>(null);

  // Código final ingresado por el repartidor
const [codigoFinal, setCodigoFinal] = useState("");

  const [motivoLiberacion, setMotivoLiberacion] =
    useState("");

  const [tipoIncidencia, setTipoIncidencia] =
    useState("");

  const [descripcionIncidencia, setDescripcionIncidencia] =
    useState("");

  const [error, setError] = useState("");
  
const [ahora, setAhora] = useState(Date.now());
const setEntregaActiva=useCallback((entrega:EntregaActiva|null)=>{
  const nueva=identidadEntrega(entrega);
  if(nueva!==identidad.current){
    identidad.current=nueva;
    setCodigoLlegada(null);setCodigoRetiro(null);setCodigoDevolucion(null);setCodigoFinal("");
    setMotivoLiberacion("");setTipoIncidencia("");setDescripcionIncidencia("");
    setAhora(Date.now());
  }
  guardarEntregaActiva(entrega);
  setUltimaConsulta(new Date());setErrorSync(false);
},[]);

useEffect(() => {
  if (entregaActiva?.estado !== "ESPERANDO_AL_CLIENTE") {
    return;
  }

  const intervalo = window.setInterval(() => {
    setAhora(Date.now());
  }, 1000);

  return () => window.clearInterval(intervalo);
}, [entregaActiva?.estado]);

const fechaLlegada =
  entregaActiva?.estado === "ESPERANDO_AL_CLIENTE"
    ? (
        entregaActiva as EntregaActiva & {
          fecha_llegada_cliente?: string | null;
        }
      ).fecha_llegada_cliente
    : null;

const segundosTranscurridos = fechaLlegada
  ? Math.max(
      0,
      Math.floor(
        (ahora - new Date(fechaLlegada).getTime()) / 1000
      )
    )
  : 0;

const segundosRestantes = Math.max(
  0,
  600 - segundosTranscurridos
);

const puedeDevolver =
  Boolean(fechaLlegada) &&
  segundosTranscurridos >= 600;

const tiempoRestante = `${String(
  Math.floor(segundosRestantes / 60)
).padStart(2, "0")}:${String(
  segundosRestantes % 60
).padStart(2, "0")}`;


  const tiposIncidencia = [
    {
      value: "PROBLEMA_CON_PEDIDO",
      label: "Problema con el pedido",
    },
    {
      value: "PROBLEMA_CON_CLIENTE",
      label: "Problema con el cliente",
    },
    {
      value: "PROBLEMA_CON_COMERCIO",
      label: "Problema con el comercio",
    },
    {
      value: "OTRO",
      label: "Otro problema",
    },
  ];

  // =========================
  // CARGAR PERFIL
  // =========================

  useEffect(() => {
    let vigente=true;
    setCargando(true);setError("");setErrorEstadisticas("");
    async function cargarPerfil(){
      try {
        const perfil=await obtenerMiPerfilRepartidor();
        if(!vigente)return;
        if(!perfil){
          setRepartidor(null);setEstadisticas(null);setGanancias([]);setEntregaActiva(null);setEntregasDisponibles([]);
          return;
        }
        // Consultar primero la operación activa. Un fallo estadístico no debe
        // ocultar las entregas que el repartidor necesita completar.
        const activa=perfil.estado==="ACTIVO"?await obtenerEntregaActiva():null;
        if(!vigente)return;
        setEntregaActiva(activa);setRepartidor(perfil);
        setEntregasDisponibles([]);setErrorDisponibles("");
        setBuscandoEntregas(perfil.disponibilidad==="DISPONIBLE"&&!activa);
        const [stats,historial]=await Promise.allSettled([obtenerEstadisticasRepartidor(),obtenerMisGanancias()]);
        if(!vigente)return;
        setEstadisticas(stats.status==="fulfilled"?stats.value:null);
        setGanancias(historial.status==="fulfilled"?historial.value:[]);
        if(stats.status==="rejected"||historial.status==="rejected")setErrorEstadisticas("No pudimos cargar todas las estadísticas. Tus entregas siguen disponibles.");
      }catch(error){
        if(vigente){setRepartidor(null);setError(error instanceof Error?error.message:"No pudimos cargar tu perfil Delivery.");}
      }finally{if(vigente)setCargando(false);}
    }
    void cargarPerfil();
    return()=>{vigente=false;};
  }, [revisionPerfil]);

  const puedeConsultar=repartidor?.estado==="ACTIVO"&&repartidor.disponibilidad==="DISPONIBLE"&&!entregaActiva&&!cargando&&!procesando&&!confirmation.options;
  useEffect(()=>{
    if(!puedeConsultar)return;
    let ctrl:AbortController|null=null;
    async function actualizarDisponibles(){
      if(document.visibilityState!=="visible"||ctrl)return;
      const nueva=new AbortController();ctrl=nueva;setBuscandoEntregas(true);
      try{const disponibles=await listarEntregasDisponibles(nueva.signal);if(!nueva.signal.aborted){setEntregasDisponibles(disponibles);setErrorDisponibles("");}}
      catch{if(!nueva.signal.aborted)setErrorDisponibles("No pudimos actualizar las oportunidades. Consultá nuevamente antes de aceptar.");}
      finally{if(ctrl===nueva){ctrl=null;if(!nueva.signal.aborted)setBuscandoEntregas(false);}}
    }
    void actualizarDisponibles();
    const intervalo=window.setInterval(()=>void actualizarDisponibles(),20000);
    const visible=()=>{if(document.visibilityState==="visible")void actualizarDisponibles();else ctrl?.abort();};
    document.addEventListener("visibilitychange",visible);
    return()=>{window.clearInterval(intervalo);document.removeEventListener("visibilitychange",visible);ctrl?.abort();setBuscandoEntregas(false);};
  },[puedeConsultar,consultaEntregas]);

  // =========================
  // INICIAR JORNADA
  // =========================

  const handleIniciarJornada = async () => {
    try {
      setError("");
      setProcesando(true);

      const actualizado =
        await iniciarJornadaDelivery();

      setRepartidor(actualizado);

      setEntregasDisponibles([]);
      setPulsoFinalizado(false);setAviso("Jornada iniciada. Ya podés recibir oportunidades.");
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "No pudimos iniciar la jornada"
      );
    } finally {
      setProcesando(false);
    }
  };

  // =========================
  // TERMINAR JORNADA
  // =========================

  const handleTerminarJornada = async () => {
    try {
      setError("");
      setProcesando(true);

      const actualizado =
        await terminarJornadaDelivery();

      setRepartidor(actualizado);
      setEntregasDisponibles([]);
      setPulsoFinalizado(false);setAviso("Jornada finalizada.");
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "No pudimos terminar la jornada"
      );
    } finally {
      setProcesando(false);
    }
  };

  // =========================
  // ACEPTAR ENTREGA
  // =========================

  const handleAceptarEntrega = async (
    entregaId: number
  ) => {
    if(procesando||entregaActiva||errorDisponibles)return;
    const oferta=entregasDisponibles.find(e=>e.id===entregaId);
    if(!oferta||!await confirmation.ask({title:"Aceptar entrega",message:"Confirmá que podés retirar el pedido y llevarlo al destino. La disponibilidad se valida al aceptar.",detail:`Pedido #${oferta.pedido_id} · ${oferta.comercio_nombre}\nImporte previsto: ${monedaPedido(oferta.ganancia_repartidor)}`,confirmLabel:"Aceptar entrega"}))return;
    try {
      setError("");setAviso("");setPulsoFinalizado(false);
      setProcesando(true);

      const entregaAceptada =
        await aceptarEntrega(entregaId);

      setEntregaActiva(entregaAceptada);
      setEntregasDisponibles([]);

      const perfilActualizado =
        await obtenerMiPerfilRepartidor();

      setRepartidor(perfilActualizado);
      setEntregasDisponibles([]);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "No pudimos aceptar la entrega"
      );
    } finally {
      setProcesando(false);
    }
  };

  // =========================
  // LLEGAR AL COMERCIO
  // =========================

  const handleLlegarAlComercio = async () => {
    if (!entregaActiva) return;

    try {
      setError("");
      setProcesando(true);

      const entregaActualizada =
        await llegarAlComercio(
          entregaActiva.id
        );

      setEntregaActiva(entregaActualizada);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "No pudimos registrar la llegada al comercio"
      );
    } finally {
      setProcesando(false);
    }
  };

  // =========================
  // EXTENDER LLEGADA
  // =========================

  const handleExtenderLlegada = async () => {
    if (!entregaActiva) return;

    try {
      setError("");
      setProcesando(true);

      const entregaActualizada =
        await extenderLlegadaEntrega(
          entregaActiva.id
        );

      setEntregaActiva(entregaActualizada);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "No pudimos extender el tiempo de llegada"
      );
    } finally {
      setProcesando(false);
    }
  };

  // =========================
  // CÓDIGO LLEGADA
  // =========================

  const handleObtenerCodigoLlegada =
    async () => {
      if (!entregaActiva) return;

      try {
        setError("");
        setProcesando(true);

        const respuesta =
          await obtenerCodigoLlegada(
            entregaActiva.id
          );

        setCodigoLlegada(
          respuesta.codigo_llegada
        );
      } catch (error) {
        setError(
          error instanceof Error
            ? error.message
            : "No pudimos obtener el código de llegada"
        );
      } finally {
        setProcesando(false);
      }
    };

  // =========================
  // CÓDIGO RETIRO
  // =========================

  const handleObtenerCodigoRetiro =
    async () => {
      if (!entregaActiva) return;

      try {
        setError("");
        setProcesando(true);

        const respuesta =
          await obtenerCodigoRetiro(
            entregaActiva.id
          );

        setCodigoRetiro(
          respuesta.codigo_retiro
        );
      } catch (error) {
        setError(
          error instanceof Error
            ? error.message
            : "No pudimos obtener el código de retiro"
        );
      } finally {
        setProcesando(false);
      }
    };

  // =========================
  // CAMINO AL CLIENTE
  // =========================

  const handleIniciarCamino = async () => {
    if (!entregaActiva) return;

    try {
      setError("");
      setProcesando(true);

      const entregaActualizada =
        await iniciarCaminoEntrega(
          entregaActiva.id
        );

      setEntregaActiva(entregaActualizada);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "No pudimos iniciar el camino al cliente"
      );
    } finally {
      setProcesando(false);
    }
  };

  // =========================
  // LLEGAR AL CLIENTE
  // =========================

  const handleLlegarAlCliente = async () => {
    if (!entregaActiva) return;

    try {
      setError("");
      setProcesando(true);

      const entregaActualizada =
        await llegarAlCliente(
          entregaActiva.id
        );

      setEntregaActiva(entregaActualizada);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "No pudimos registrar la llegada al cliente"
      );
    } finally {
      setProcesando(false);
    }
  };

  // =========================
// CONFIRMAR ENTREGA FINAL
// =========================

const handleConfirmarEntregaFinal = async () => {
  if (!entregaActiva || procesando) return;

  const codigo = codigoFinal.trim().toUpperCase();

  if (!/^[A-Z0-9]{6}$/.test(codigo)) {
    setError("Ingresá un código válido de 6 caracteres.");
    return;
  }

  try {
    setError("");
    setProcesando(true);

    const confirmada=await confirmarCodigoFinal(entregaActiva.id, codigo);

    setPulsoFinalizado(confirmada.estado==="ENTREGADO");
    setAviso(confirmada.estado==="ENTREGADO"?`Pulso completo · Pedido #${entregaActiva.pedido_id} verificado.`:`Pedido #${entregaActiva.pedido_id} · Consultá el estado actualizado.`);
    setErrorEstadisticas("Actualizando importes registrados…");
    setCodigoFinal("");
    setEntregaActiva(null);
    setEntregasDisponibles([]);
    const [perfil, stats, historial] = await Promise.allSettled([
      obtenerMiPerfilRepartidor(), obtenerEstadisticasRepartidor(), obtenerMisGanancias(),
    ]);
    if(perfil.status==="fulfilled")setRepartidor(perfil.value);
    else setError("Entrega confirmada. Actualizá tu perfil para consultar la jornada.");
    if(stats.status==="fulfilled")setEstadisticas(stats.value);
    if(historial.status==="fulfilled")setGanancias(historial.value);
    setErrorEstadisticas(stats.status==="rejected"||historial.status==="rejected"?"Entrega confirmada. No pudimos actualizar todos los importes.":"");
  } catch (error) {
    setError(
      error instanceof Error
        ? error.message
        : "No pudimos confirmar la entrega."
    );
  } finally {
    setProcesando(false);
  }
};

  
const handleActualizarEntrega = async () => {
  try {
    setError("");
    setProcesando(true);

    const perfil = await obtenerMiPerfilRepartidor();
    const activa = perfil?.estado==="ACTIVO"?await obtenerEntregaActiva():null;
    setEntregaActiva(activa);setRepartidor(perfil);
    if (!activa&&perfil) {
      const [stats,historial]=await Promise.allSettled([obtenerEstadisticasRepartidor(),obtenerMisGanancias()]);
      if(stats.status==="fulfilled")setEstadisticas(stats.value);
      if(historial.status==="fulfilled")setGanancias(historial.value);
      setErrorEstadisticas(stats.status==="rejected"||historial.status==="rejected"?"No pudimos actualizar todos los importes.":"");
      setEntregasDisponibles([]);setConsultaEntregas(n=>n+1);
    }
  } catch (error) {
    setError(
      error instanceof Error
        ? error.message
        : "No pudimos actualizar la entrega"
    );
    setErrorSync(true);
  } finally {
    setProcesando(false);
  }
};


  // Update the current task without replacing the screen or interrupting forms.
  const consultarActiva=Boolean(entregaActiva||repartidor?.disponibilidad==="OCUPADO");
  useEffect(()=>{
    if(!consultarActiva||cargando||procesando||confirmation.options)return;
    let ctrl:AbortController|null=null;
    async function consultar(){
      if(document.visibilityState!=="visible"||ctrl)return;
      const nueva=new AbortController();ctrl=nueva;setActualizandoActiva(true);
      try{
        const activa=await obtenerEntregaActiva(nueva.signal);
        if(nueva.signal.aborted)return;
        if(!activa){
          const perfil=await obtenerMiPerfilRepartidor(nueva.signal);
          if(nueva.signal.aborted)return;
          setRepartidor(perfil);setConsultaEntregas(n=>n+1);
          setRevisionPerfil(n=>n+1);
        }
        setEntregaActiva(activa);
      }catch{if(!nueva.signal.aborted)setErrorSync(true);}
      finally{if(ctrl===nueva){ctrl=null;if(!nueva.signal.aborted)setActualizandoActiva(false);}}
    }
    const intervalo=window.setInterval(()=>void consultar(),15000);
    const visible=()=>{if(document.visibilityState==="visible")void consultar();else ctrl?.abort();};
    document.addEventListener("visibilitychange",visible);
    return()=>{window.clearInterval(intervalo);document.removeEventListener("visibilitychange",visible);ctrl?.abort();setActualizandoActiva(false);};
  },[consultarActiva,cargando,procesando,confirmation.options,setEntregaActiva]);

  // =========================
  // LIBERAR ENTREGA
  // =========================

  const handleLiberarEntrega = async () => {
    if (!entregaActiva||procesando) return;

    const motivo =
      motivoLiberacion.trim();

    if (!motivo) {
      setError(
        "Ingresá el motivo de la liberación"
      );
      return;
    }

    if(!await confirmation.ask({title:"Liberar entrega",message:"La entrega dejará de estar asignada a tu perfil. Usá esta opción solo si no retiraste la mercadería.",detail:`Pedido #${entregaActiva.pedido_id}`,confirmLabel:"Liberar entrega",tone:"danger"}))return;
    try {
      setError("");
      setProcesando(true);

      await liberarEntrega(
        entregaActiva.id,
        motivo
      );

      setEntregaActiva(null);
      setMotivoLiberacion("");

      const perfil =
        await obtenerMiPerfilRepartidor();

      setRepartidor(perfil);

      const entregas =
        await listarEntregasDisponibles();

      setEntregasDisponibles(entregas);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "No pudimos liberar la entrega"
      );
    } finally {
      setProcesando(false);
    }
  };

  // =========================
  // INCIDENCIA
  // =========================

  const handleCrearIncidencia = async () => {
    if (!entregaActiva) return;

    const tipo =
      tipoIncidencia.trim();

    const descripcion =
      descripcionIncidencia.trim();

    if (!tipo) {
      setError(
        "Seleccioná el tipo de incidencia"
      );
      return;
    }

    if (!descripcion) {
      setError(
        "Ingresá una descripción"
      );
      return;
    }

    try {
      setError("");
      setProcesando(true);

      await crearIncidenciaEntrega(
        entregaActiva.id,
        tipo,
        descripcion
      );

      setTipoIncidencia("");
      setDescripcionIncidencia("");
      setPulsoFinalizado(false);setAviso("Incidencia registrada. El equipo de soporte podrá revisarla.");
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "No pudimos registrar la incidencia"
      );
    } finally {
      setProcesando(false);
    }
  };

  // =========================
  // DEVOLUCIÓN
  // =========================

  const handleIniciarDevolucion = async () => {
    if (!entregaActiva||procesando) return;
    if(!await confirmation.ask({title:"Iniciar devolución",message:"El pedido debe regresar al comercio. No confirmes la entrega al cliente si no recibió los productos.",detail:`Pedido #${entregaActiva.pedido_id}`,confirmLabel:"Iniciar devolución",tone:"danger"}))return;
    try {
      setError("");
      setProcesando(true);

      const entregaActualizada =
        await iniciarDevolucionEntrega(
          entregaActiva.id
        );

      setEntregaActiva(entregaActualizada);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "No pudimos iniciar la devolución"
      );
    } finally {
      setProcesando(false);
    }
  };

  const handleLlegarDevolucionComercio =
    async () => {
      if (!entregaActiva) return;

      try {
        setError("");
        setProcesando(true);

        const entregaActualizada =
          await llegarDevolucionComercio(
            entregaActiva.id
          );

        setEntregaActiva(
          entregaActualizada
        );
      } catch (error) {
        setError(
          error instanceof Error
            ? error.message
            : "No pudimos registrar la llegada al comercio"
        );
      } finally {
        setProcesando(false);
      }
    };

  const handleObtenerCodigoDevolucion =
    async () => {
      if (!entregaActiva) return;

      try {
        setError("");
        setProcesando(true);

        const respuesta =
          await obtenerCodigoDevolucion(
            entregaActiva.id
          );

        setCodigoDevolucion(
          respuesta.codigo_devolucion
        );
      } catch (error) {
        setError(
          error instanceof Error
            ? error.message
            : "No pudimos obtener el código de devolución"
        );
      } finally {
        setProcesando(false);
      }
    };

  // =========================
  // CARGANDO
  // =========================

  if (cargando) {
    return (
      <PageContainer className="delivery-workspace mobile-workspace">
        <LoadingState message="Cargando Delivery..." />
      </PageContainer>
    );
  }

  // =========================
  // ERROR INICIAL
  // =========================

  if (error && !repartidor) {
    return (
      <PageContainer className="delivery-workspace mobile-workspace">
        <button className="flow-back" type="button" onClick={()=>navigate("/app")}><ArrowLeft size={17}/> Inicio</button>
        <PageHeader
          title="Delivery"
          description="Gestioná tus entregas con AURALOVI."
        />

        <EmptyState
          title="No pudimos cargar Delivery"
          description={error}
          action={
            <Button onClick={()=>setRevisionPerfil(r=>r+1)}>Reintentar</Button>
          }
        />
      </PageContainer>
    );
  }

  // =========================
  // NO ES REPARTIDOR
  // =========================

  if (!repartidor) {
    return (
      <PageContainer className="delivery-workspace mobile-workspace courier-workspace">
        <button
          className="flow-back"
          type="button"
          onClick={() => navigate("/app")}
        >
          <ArrowLeft size={17}/> Inicio
        </button>

        <header className="courier-hero"><img src={delivery3d} alt=""/><div><div className="auralovi-heading-row"><h1>Repartí en tu barrio</h1><BrandMark /></div><p>Tu espacio para recibir y realizar entregas.</p></div></header>

        <Card className="delivery-welcome-card">
          <div><h2>Empezá a repartir</h2><p>Activá tu perfil para recibir oportunidades en tu zona cuando inicies tu jornada.</p></div>
          <div className="delivery-welcome-steps">
            <div><MapPin size={19}/><span><strong>Elegí una zona</strong><small>Seleccioná dónde vas a trabajar.</small></span></div>
            <div><Bike size={19}/><span><strong>Tu transporte</strong><small>A pie, bicicleta, moto o auto.</small></span></div>
            <div><Package size={19}/><span><strong>Recibí oportunidades</strong><small>Revisá cada entrega y su importe antes de aceptar.</small></span></div>
          </div>
          <Button fullWidth onClick={()=>navigate("/delivery/activar")}>Configurar mi perfil</Button>
        </Card>
      </PageContainer>
    );
  }

  // =========================
  // PANEL REPARTIDOR
  // =========================

  const disponible=repartidor.estado==="ACTIVO"&&repartidor.disponibilidad==="DISPONIBLE"&&!entregaActiva;
  const etapa=entregaActiva?etapaRepartidor(entregaActiva.estado):-1;
  const trayectoria=estadisticas?trayectoriaPulso(estadisticas.entregas_completadas):null;
  const Insignia=trayectoria?.nombre==="Chispa"?Flame:trayectoria?.nombre==="Constelación"?Sparkles:trayectoria?.nombre==="Galaxia"?Star:Orbit;
  const estadoJornada=entregaActiva?"En entrega":repartidor.estado!=="ACTIVO"?"Perfil inactivo":disponible?"Disponible":repartidor.disponibilidad==="OCUPADO"?"En entrega":"Fuera de jornada";
  return (
    <PageContainer className="delivery-workspace mobile-workspace courier-workspace">
      <ConfirmationDialog {...confirmation}/>
      <nav className="courier-nav"><button className="flow-back" type="button" disabled={procesando} onClick={()=>navigate("/app")}><ArrowLeft size={17}/> Inicio</button><BrandMark className="auralovi-mark--nav" /><button type="button" className="courier-refresh" disabled={procesando} onClick={()=>void handleActualizarEntrega()}><RefreshCw size={17}/> Actualizar</button></nav>
      <header className="courier-hero"><img src={delivery3d} alt=""/><div><h1>Mi jornada</h1><p>Gestioná tus entregas y tu actividad.</p></div></header>
      {aviso&&<div className="courier-notice" role="status" data-pulse={pulsoFinalizado&&!entregaActiva}>
        {pulsoFinalizado&&!entregaActiva?<Flame size={25}/>:<CheckCircle2 size={20}/>}
        <span>{aviso}{pulsoFinalizado&&!entregaActiva&&<span className="courier-pulse-finished" aria-label="4 de 4 etapas confirmadas">{hitosPulso.map(hito=><i key={hito}/>)}</span>}</span>
        <button type="button" aria-label="Cerrar aviso" onClick={()=>{setAviso("");setPulsoFinalizado(false)}}>×</button>
      </div>}
      {error && (
        <div
          className="error-message"
          role="alert"
        >
          {error}
        </div>
      )}

      {/* PERFIL */}

      <Card className="delivery-profile-card courier-shift" data-availability={disponible?"available":entregaActiva?"busy":"offline"}>
        <div className="delivery-profile-card__header">
          <div>
            <span className="courier-shift-label"><Radio size={16}/> Disponibilidad</span>
            <h2>{estadoJornada}</h2>
            <p>{entregaActiva?"Completá tu entrega actual.":disponible?"Recibí oportunidades de tu zona.":repartidor.estado!=="ACTIVO"?"Tu perfil no puede recibir entregas.": "Iniciá tu jornada cuando estés listo."}</p>
          </div>

          <span className="courier-shift-dot" aria-hidden="true"><Power size={22}/></span>
        </div>
        <div className="delivery-profile-grid">
          <div className="delivery-info-item">
            <span>Perfil</span><strong>{repartidor.estado==="ACTIVO"?"Activo":repartidor.estado==="INACTIVO"?"Inactivo":repartidor.estado}</strong>
          </div>
          <div className="delivery-info-item">
            <span>Transporte</span>
            <strong>
              {({A_PIE:"A pie",BICI:"Bicicleta",MOTO:"Moto",AUTO:"Auto"} as Record<string,string>)[repartidor.transporte]??repartidor.transporte}
            </strong>
          </div>
        </div>

        <div className="delivery-profile-actions">
          {repartidor.disponibilidad ===
            "NO_DISPONIBLE" && !entregaActiva && repartidor.estado==="ACTIVO" && (
            <Button
              fullWidth
              onClick={handleIniciarJornada}
              disabled={procesando}
            >
              {procesando
                ? "Iniciando..."
                : "Iniciar jornada"}
            </Button>
          )}

          {repartidor.disponibilidad ===
            "DISPONIBLE" && !entregaActiva && repartidor.estado==="ACTIVO" && (
            <Button variant="secondary"
              fullWidth
              onClick={handleTerminarJornada}
              disabled={procesando}
            >
              {procesando
                ? "Terminando..."
                : "Terminar jornada"}
            </Button>
          )}
        </div>
      </Card>

      {/* ENTREGAS DISPONIBLES */}

      {disponible && repartidor.estado==="ACTIVO" && (
        <section className="delivery-section">
          <div className="delivery-oportunidades-cabecera"><h2 className="delivery-section__title">Entregas disponibles</h2><Button variant="secondary" disabled={buscandoEntregas||procesando} onClick={()=>setConsultaEntregas(n=>n+1)}><RefreshCw size={16}/> {buscandoEntregas?"Consultando…":"Actualizar"}</Button></div>
          <div className="courier-opportunities-meta"><span><Radio size={15}/> {buscandoEntregas?"Consultando oportunidades":errorDisponibles?"Consulta interrumpida":"Buscando en tu zona"}</span><strong>{entregasDisponibles.length} disponibles</strong></div>
          {errorDisponibles&&<p role="status" className="delivery-oportunidades-error">{errorDisponibles}</p>}

          {buscandoEntregas&&entregasDisponibles.length===0?<LoadingState message="Buscando entregas en tu zona…"/>:errorDisponibles&&entregasDisponibles.length===0?null:entregasDisponibles.length === 0 ? (
            <EmptyState
              title="No hay entregas disponibles"
              description="Cuando aparezca una entrega en tu zona, la vas a ver acá."
            />
          ) : (
            <div className="delivery-jobs-list">
              {entregasDisponibles.map(
                (entrega) => (
                  <Card
                    key={entrega.id}
                    className="delivery-job-card"
                  >
                    <div className="delivery-job-card__info">
                      <span>
                        Pedido #{entrega.pedido_id}
                      </span>
                      <div className="delivery-punto-retiro"><MapPin size={18}/><div><b>{entrega.comercio_nombre}</b><small>{entrega.comercio_direccion}</small></div></div>

                      <strong className="delivery-job-pay">
                        <small>Importe previsto</small>$
                        {Number(
                          entrega.ganancia_repartidor
                        ).toLocaleString(
                          "es-AR",
                          {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          }
                        )}
                      </strong>
                    </div>

                    <Button
                      fullWidth
                      disabled={procesando||Boolean(errorDisponibles)}
                      onClick={() =>
                        handleAceptarEntrega(
                          entrega.id
                        )
                      }
                    >
                      {procesando
                        ? "Aceptando..."
                        : "Aceptar entrega"}
                    </Button>
                  </Card>
                )
              )}
            </div>
          )}
        </section>
      )}

      {repartidor.disponibilidad ===
        "OCUPADO" &&
        !entregaActiva && (
          <Card>
            <p>
              Tenés una entrega activa. Terminá
              la entrega antes de finalizar tu
              jornada.
            </p>
          </Card>
        )}

      {/* ENTREGA ACTIVA */}

      {entregaActiva && (
        <section className="delivery-section">
          <h2 className="delivery-section__title">
            Entrega activa
          </h2>

          <Card className="delivery-active-card">
            <div className="delivery-active-card__header">
              <div>
                <span className="delivery-eyebrow">
                  Pedido
                </span>

                <h2>
                  #{entregaActiva.pedido_id}
                </h2>
              </div>

              <span className="courier-stage-badge" data-stage={etapa>=0?"normal":"attention"}>{estadoRepartidor(entregaActiva.estado)}</span>
            </div>

            <PulsoEntrega estado={entregaActiva.estado} desactualizado={errorSync}/>
            <div className="courier-sync" data-error={errorSync}><span><Radio size={16}/> {errorSync?"Sin actualización":actualizandoActiva?"Consultando…":"Seguimiento automático"}</span>{ultimaConsulta&&<time dateTime={ultimaConsulta.toISOString()}>{ultimaConsulta.toLocaleTimeString("es-AR",{hour:"2-digit",minute:"2-digit"})}</time>}</div>
            {errorSync&&<p className="courier-warning">Mostramos el último estado conocido. Actualizá antes de continuar.</p>}
            <div className="courier-pulse-finances">
              <div><span>Importe previsto de esta entrega</span><strong>{monedaPedido(entregaActiva.ganancia_repartidor)}</strong><small>No se suma hasta el cierre confirmado.</small></div>
              <div><span>Importe acumulado registrado</span><strong>{estadisticas?monedaPedido(estadisticas.ganancia_total):"—"}</strong><small>{errorEstadisticas?"Última consulta disponible":"Histórico · no es saldo bancario"}</small></div>
            </div>

            <div className="delivery-ruta courier-route"><div><Store size={21}/><span>Retiro en el comercio</span><strong>{entregaActiva.comercio_nombre}</strong><small>{entregaActiva.comercio_direccion}</small></div><div><MapPin size={21}/><span>Destino del pedido</span><strong>{entregaActiva.destino}</strong><small>Dirección privada · solo para esta entrega</small></div></div>
            <div className="delivery-active-actions">
              {etapa<0&&<div className="courier-warning"><AlertTriangle size={18}/> {entregaActiva.estado.startsWith("BLOQUEADA")?"La verificación está bloqueada. Reportá el problema y aguardá la intervención de soporte.":entregaActiva.estado==="DEVOLUCION_CONFIRMADA"?"El comercio debe inspeccionar la devolución antes del cierre.":entregaActiva.estado==="DEVOLUCION_CON_PROBLEMA"?"La devolución requiere revisión de soporte.":estadoRepartidor(entregaActiva.estado)}</div>}

              {entregaActiva.estado ===
                "ASIGNADA" && (
                <>
                  <Button
                    fullWidth
                    disabled={procesando||errorSync}
                    onClick={
                      handleLlegarAlComercio
                    }
                  >
                    {procesando
                      ? "Registrando..."
                      : "Llegué al comercio"}
                  </Button>

                  <Button variant="secondary"
                    fullWidth
                    disabled={procesando||errorSync}
                    onClick={
                      handleExtenderLlegada
                    }
                  >
                    Necesito más tiempo (+15 min)
                  </Button>
                </>
              )}

              {entregaActiva.estado ===
                "EN_COMERCIO" && (
                <div className="delivery-code-box">
                  {!codigoLlegada ? (
                    <Button
                      fullWidth
                      disabled={procesando||errorSync}
                      onClick={
                        handleObtenerCodigoLlegada
                      }
                    >
                      Mostrar código de llegada
                    </Button>
                  ) : (
                    <>
                      <span>
                        Código de llegada
                      </span>
                      <strong>
                        {codigoLlegada}
                      </strong>
                      <p>
                        Mostrale este código al
                        comercio.
                      </p>
                    </>
                  )}
                </div>
              )}

              {entregaActiva.estado ===
                "LLEGADA_CONFIRMADA" && (
                <div className="delivery-code-box">
                  {!puedeMostrarRetiro(entregaActiva.estado,entregaActiva.pedido_estado)&&entregaActiva.pedido_estado!==undefined?<div className="courier-waiting"><Clock size={23}/><strong>El comercio está preparando el pedido</strong><p>El código de retiro se habilita cuando esté listo.</p></div>:!codigoRetiro ? (
                    <Button
                      fullWidth
                      disabled={procesando||errorSync}
                      onClick={
                        handleObtenerCodigoRetiro
                      }
                    >
                      Mostrar código de retiro
                    </Button>
                  ) : (
                    <>
                      <span>
                        Código de retiro
                      </span>
                      <strong>
                        {codigoRetiro}
                      </strong>
                      <p>
                        Mostrale este código al
                        comercio.
                      </p>
                    </>
                  )}
                </div>
              )}

              {entregaActiva.estado ===
                "RETIRADO" && (
                <>
                  <Button
                    fullWidth
                    disabled={procesando||errorSync}
                    onClick={handleIniciarCamino}
                  >
                    Iniciar camino al cliente
                  </Button>

                  <Button variant="secondary"
                    fullWidth
                    disabled={procesando||errorSync}
                    onClick={
                      handleIniciarDevolucion
                    }
                  >
                    Devolver al comercio
                  </Button>
                </>
              )}

              {entregaActiva.estado ===
                "EN_CAMINO" && (
                <Button
                  fullWidth
                  disabled={procesando||errorSync}
                  onClick={
                    handleLlegarAlCliente
                  }
                >
                  Llegué al cliente
                </Button>
              )}
              
{entregaActiva.estado === "ESPERANDO_AL_CLIENTE" && (
  <div className="delivery-code-box">
    <span>Entrega en destino</span>

    <h3>Confirmar entrega</h3>

    <p>
      Solicitale al cliente su código final de
      6 caracteres para confirmar la entrega.
    </p>

    <input
      className="delivery-input"
      type="text"
      value={codigoFinal}
      onChange={(event) =>
        setCodigoFinal(
          event.target.value
            .toUpperCase()
            .replace(/[^A-Z0-9]/g, "")
            .slice(0, 6)
        )
      }
      aria-label="Código final del cliente"
      placeholder="Código del cliente"
      maxLength={6}
      autoComplete="off"
      disabled={procesando||errorSync}
    />

    <Button
      fullWidth
      disabled={procesando || errorSync || codigoFinal.length !== 6}
      onClick={handleConfirmarEntregaFinal}
    >
      {procesando ? "Confirmando..." : "Confirmar entrega"}
    </Button>

    <div className="delivery-secondary-box">
      <h3>¿El cliente no responde?</h3>

      {fechaLlegada ? (
        <p>
          {puedeDevolver
            ? "Ya podés iniciar la devolución."
            : `Podés iniciar la devolución en ${tiempoRestante}.`}
        </p>
      ) : (
        <p>
          No pudimos determinar el tiempo de espera.
          Actualizá la entrega.
        </p>
      )}

      <Button
        fullWidth
        disabled={procesando || errorSync || !puedeDevolver}
        onClick={handleIniciarDevolucion}
      >
        {procesando ? "Procesando..." : "Iniciar devolución"}
      </Button>
    </div>
  </div>
)}


              {esDevolucionEnCamino(entregaActiva.estado) && (
                <Button
                  fullWidth
                  disabled={procesando||errorSync}
                  onClick={
                    handleLlegarDevolucionComercio
                  }
                >
                  Llegué al comercio con la
                  devolución
                </Button>
              )}

              {entregaActiva.estado ===
                "DEVOLUCION_EN_COMERCIO" && (
                <div className="delivery-code-box">
                  {!codigoDevolucion ? (
                    <Button
                      fullWidth
                      disabled={procesando||errorSync}
                      onClick={
                        handleObtenerCodigoDevolucion
                      }
                    >
                      Mostrar código de devolución
                    </Button>
                  ) : (
                    <>
                      <span>
                        Código de devolución
                      </span>

                      <strong>
                        {codigoDevolucion}
                      </strong>

                      <p>
                        Mostrale este código al
                        comercio.
                      </p>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* LIBERAR */}

            {[
              "ASIGNADA",
              "EN_COMERCIO",
              "LLEGADA_CONFIRMADA",
            ].includes(entregaActiva.estado) && (
              <details className="delivery-secondary-box courier-support">
                <summary>No puedo continuar <ChevronDown size={18}/></summary>

                <input
                  className="delivery-input"
                  type="text"
                  value={motivoLiberacion}
                  onChange={(event) =>
                    setMotivoLiberacion(
                      event.target.value
                    )
                  }
                  aria-label="Motivo de la liberación"
                  placeholder="Motivo de la liberación"
                  maxLength={100}
                  disabled={procesando}
                />

                <Button
                  fullWidth
                  variant="secondary"
                  onClick={handleLiberarEntrega}
                  disabled={
                    procesando || errorSync ||
                    !motivoLiberacion.trim()
                  }
                >
                  {procesando
                    ? "Liberando..."
                    : "Liberar entrega"}
                </Button>
              </details>
            )}

            {/* INCIDENCIA */}

            <details className="delivery-secondary-box courier-support">
              <summary>Ayuda con esta entrega <ChevronDown size={18}/></summary>

              <select
                className="delivery-form-field__select"
                aria-label="Tipo de incidencia"
                value={tipoIncidencia}
                onChange={(event) =>
                  setTipoIncidencia(
                    event.target.value
                  )
                }
                disabled={procesando}
              >
                <option value="">
                  Seleccioná el problema
                </option>

                {tiposIncidencia.map(
                  (tipo) => (
                    <option
                      key={tipo.value}
                      value={tipo.value}
                    >
                      {tipo.label}
                    </option>
                  )
                )}
              </select>

              <textarea
                className="delivery-textarea"
                value={descripcionIncidencia}
                onChange={(event) =>
                  setDescripcionIncidencia(
                    event.target.value
                  )
                }
                aria-label="Descripción de la incidencia"
                placeholder="Contanos brevemente qué pasó"
                maxLength={1000}
                disabled={procesando}
              />

              <Button
                fullWidth
                variant="secondary"
                onClick={handleCrearIncidencia}
                disabled={
                  procesando ||
                  !tipoIncidencia ||
                  !descripcionIncidencia.trim()
                }
              >
                {procesando
                  ? "Reportando..."
                  : "Reportar problema"}
              </Button>
            </details>
          </Card>
        </section>
      )}
      {/* ESTADÍSTICAS */}
      {errorEstadisticas&&<div role="status" className="delivery-oportunidades-error">{errorEstadisticas}</div>}

      {estadisticas && (
        <section className="delivery-section">
          <h2 className="delivery-section__title">
            <Wallet size={20}/> Mi actividad
          </h2>

          <Card className="courier-pulse-profile">
            <div className="courier-pulse-profile-header">
              <span className="courier-pulse-emblem" data-earned={Boolean(trayectoria&&trayectoria.total>0)} aria-hidden="true"><Insignia size={29}/><Sparkles size={13}/></span>
              <div><h3>Tu trayectoria</h3><p>{trayectoria?trayectoria.nombre:"Reconocimiento no disponible"}</p></div>
              {trayectoria&&<div className="courier-pulse-total"><strong>{trayectoria.total.toLocaleString("es-AR")}</strong><span>entregas completadas</span></div>}
            </div>
            {trayectoria&&<div className="courier-pulse-milestone">
              <div><span>{trayectoria.siguiente?`Próxima insignia: ${trayectoria.siguiente}`:"Insignia Galaxia alcanzada"}</span><strong>{trayectoria.meta?`${trayectoria.total.toLocaleString("es-AR")} / ${trayectoria.meta}`:"Completada"}</strong></div>
              <progress max={trayectoria.meta??100} value={trayectoria.meta?trayectoria.total:100} aria-label={trayectoria.siguiente?`Entregas confirmadas hacia ${trayectoria.siguiente}`:"Trayectoria completada"}/>
              <small>Reconocimiento visual, sin valor monetario.</small>
            </div>}
            <div className="courier-pulse-registered"><Wallet size={20}/><div><span>Importe acumulado registrado</span><strong>{monedaPedido(estadisticas.ganancia_total)}</strong><small>{errorEstadisticas?"Última consulta disponible":"Histórico de entregas remuneradas"}</small></div></div>
          </Card>
          <div className="delivery-stats-grid">
            <Card className="delivery-stat-card">
              <span><Star size={16}/> Calificación</span>
              <strong>
                {estadisticas.calificacion_promedio !==
                null
                  ? estadisticas.calificacion_promedio.toFixed(
                      1
                    )
                  : "—"}
              </strong>
            </Card>

            <Card className="delivery-stat-card">
              <span><Clock size={16}/> Bono pendiente</span>
              <strong>
                $
                {Number(
                  estadisticas.bono_pendiente
                ).toLocaleString("es-AR", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </strong>
            </Card>
          </div>
          <p className="courier-earnings-note">Importes registrados por AURALOVI; no representan una transferencia bancaria.</p>
        </section>
      )}

      {/* GANANCIAS */}

      {ganancias.length > 0 && (
        <section className="delivery-section">
          <h2 className="delivery-section__title">
            Historial de entregas remuneradas
          </h2>

          <div className="delivery-earnings-list">
            {ganancias.map((ganancia) => (
              <Card
                key={ganancia.id}
                className="delivery-earning-card"
              >
                <div>
                  <span>
                    Entrega #{ganancia.entrega_id}
                  </span>

                  <strong>
                    $
                    {Number(
                      ganancia.monto
                    ).toLocaleString("es-AR", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </strong>
                </div>

                <span>
                  {new Date(
                    ganancia.fecha_creacion
                  ).toLocaleDateString("es-AR")}
                </span>
              </Card>
            ))}
          </div>
        </section>
      )}

    </PageContainer>
  );
}

function PulsoEntrega({estado,desactualizado}:{estado:string;desactualizado:boolean}){
  const carga=pulsoEntrega(estado);
  return <section className="courier-pulse" aria-label="Pulso de la entrega">
    <div className="courier-pulse-top">
      <span className="courier-pulse-core" data-charged={carga!==null&&carga>0} aria-hidden="true"><Flame size={32}/></span>
      <div><h3>Pulso de la entrega</h3><p>{carga===null?"Seguimiento especial":carga===4?"Entrega verificada":`${carga} de 4 etapas confirmadas`}</p></div>
    </div>
    {carga===null?<p className="courier-pulse-paused">El recorrido normal está pausado. Consultá el estado y las acciones disponibles.</p>:<>
      <div className="courier-pulse-segments" role="progressbar" aria-label="Etapas confirmadas" aria-valuemin={0} aria-valuemax={4} aria-valuenow={carga} aria-valuetext={`${carga} de 4 etapas`}>
        {hitosPulso.map((hito,i)=><span key={hito} data-filled={i<carga}/>)}
      </div>
      <ol className="courier-progress courier-pulse-steps" aria-label="Etapas de la entrega">{hitosPulso.map((hito,i)=><li key={hito} data-step={i<carga?"done":i===carga?"current":"pending"} aria-current={i===carga?"step":undefined}><span>{i<carga?<CheckCircle2 size={17}/>:i+1}</span><small>{hito}</small></li>)}</ol>
      <p className="courier-pulse-note">{desactualizado?"Último estado consultado.":"La carga avanza con cada verificación, no por velocidad."}</p>
    </>}
  </section>;
}

export default DeliveryPage;
