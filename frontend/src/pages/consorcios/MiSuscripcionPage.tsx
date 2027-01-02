import BrandMark from "../../components/branding/BrandMark";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import {
  ArrowLeft,
  CreditCard,
  ReceiptText,
  ShieldCheck,
  CalendarDays,
  Building2,
  ChevronRight,
  Wallet,
} from "lucide-react";

import {
  obtenerSuscripcion,
  listarCobrosSuscripcion,
  iniciarCheckoutSuscripcion,
  cancelarRenovacionSuscripcion,
  verificarPagoSuscripcion,
  simularPagoSuscripcion,
} from "../../services/api";

import type {
  Suscripcion,
  CobroSuscripcion,
} from "../../services/api";

import PageContainer from "../../components/ui/PageContainer";
import LoadingState from "../../components/ui/LoadingState";
import OfertasConsorcio from "../../components/ui/OfertasConsorcio";
import "../../styles/components/contrato-piloto.css";


// =========================
// FORMATEADORES
// =========================

function formatearDinero(
  monto: string | number,
  moneda: string
) {
  return Number(monto).toLocaleString("es-AR", {
    style: "currency",
    currency: moneda,
  });
}

function formatearFecha(fecha: string | null) {
  if (!fecha) {
    return "Sin definir";
  }

  return new Date(fecha).toLocaleDateString("es-AR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

// =========================
// MI SUSCRIPCION
// =========================

function MiSuscripcionPage() {
  const { id } = useParams();

  const [suscripcion, setSuscripcion] =
    useState<Suscripcion | null>(null);

  const [cobros, setCobros] =
    useState<CobroSuscripcion[]>([]);

  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  const [contratando, setContratando] = useState(false);
  const [errorCheckout, setErrorCheckout] = useState("");
  const [verificando, setVerificando] = useState(false);
  const [mensajeVerificacion, setMensajeVerificacion] = useState("");
  const [cancelando, setCancelando] = useState(false);
  const [confirmarCancelacion, setConfirmarCancelacion] = useState(false);
  const [errorCancelacion, setErrorCancelacion] = useState("");

  // =========================
  // CARGAR INFORMACION
  // =========================

  useEffect(() => {
    let activo = true;

    const cargarDatos = async () => {
      try {
        setCargando(true);
        setError("");
        setSuscripcion(null);
        setCobros([]);

        const consorcioId = Number(id);

        if (!Number.isInteger(consorcioId) || consorcioId <= 0) {
          throw new Error("Consorcio inválido");
        }

        const [datosSuscripcion, historial] =
          await Promise.all([
            obtenerSuscripcion(consorcioId),
            listarCobrosSuscripcion(consorcioId),
          ]);

        if (activo) {
          setSuscripcion(datosSuscripcion);
          setCobros(historial);
        }
      } catch (err) {
        if (activo) {
          setError(
            err instanceof Error
              ? err.message
              : "No se pudo cargar la suscripción"
          );
        }
      } finally {
        if (activo) {
          setCargando(false);
        }
      }
    };

    cargarDatos();

    return () => {
      activo = false;
    };
  }, [id]);

  const puedeRecontratar =
    suscripcion !== null &&
    !suscripcion.vigente &&
    !suscripcion.renovacion_automatica &&
    (
      suscripcion.estado === "VENCIDA" ||
      suscripcion.estado === "ACTIVA"
    );

  const puedeContratar =
    suscripcion?.estado === "PENDIENTE" ||
    puedeRecontratar;

  // =========================
  // CONTINUAR CONTRATACION
  // =========================

  const simularPago = async () => {
    if (!suscripcion || verificando || contratando) return;
    try {
      setVerificando(true);
      setMensajeVerificacion("");
      setSuscripcion(await simularPagoSuscripcion(suscripcion.consorcio_id));
      setMensajeVerificacion("Acceso de demostración habilitado. No se realizó ningún cobro.");
    } catch (err) {
      setMensajeVerificacion(err instanceof Error ? err.message : "No se pudo simular el pago.");
    } finally {
      setVerificando(false);
    }
  };

  const verificarPago = async () => {
    if (!suscripcion || verificando || contratando) return;
    try {
      setVerificando(true);
      setMensajeVerificacion("");
      await verificarPagoSuscripcion(suscripcion.consorcio_id);
      const [actual, historial] = await Promise.all([
        obtenerSuscripcion(suscripcion.consorcio_id),
        listarCobrosSuscripcion(suscripcion.consorcio_id),
      ]);
      setSuscripcion(actual);
      setCobros(historial);
      setMensajeVerificacion(actual.vigente
        ? "Tu pago fue verificado."
        : "Todavía no encontramos un pago aprobado para activar tu plan.");
    } catch (err) {
      setMensajeVerificacion(err instanceof Error ? err.message : "No se pudo verificar el pago.");
    } finally {
      setVerificando(false);
    }
  };

  const continuarPago = async () => {
    if (
      !suscripcion ||
      !puedeContratar ||
      suscripcion.contratacion_disponible !== true ||
      contratando
    ) {
      return;
    }

    try {
      setContratando(true);
      setErrorCheckout("");

      const resultado = await iniciarCheckoutSuscripcion(
        suscripcion.consorcio_id
      );

      const url = new URL(resultado.url_checkout);

      if (
        url.protocol !== "https:" ||
        ![
          "www.mercadopago.com.ar",
          "mercadopago.com.ar",
        ].includes(url.hostname)
      ) {
        throw new Error(
          "El enlace de contratación no es válido."
        );
      }

      window.location.assign(url.href);
    } catch (err) {
      setErrorCheckout(
        err instanceof Error
          ? err.message
          : "No se pudo continuar el pago."
      );

      setContratando(false);
    }
  };

  // =========================
// CANCELAR RENOVACION
// =========================

const cancelarRenovacion = async () => {
  if (
    !suscripcion ||
    !suscripcion.vigente ||
    !suscripcion.renovacion_automatica ||
    cancelando
  ) {
    return;
  }

  try {
    setCancelando(true);
    setErrorCancelacion("");

    await cancelarRenovacionSuscripcion(
      suscripcion.consorcio_id
    );

    setSuscripcion((actual) =>
      actual
        ? {
            ...actual,
            renovacion_automatica: false,
          }
        : actual
    );

    setConfirmarCancelacion(false);
  } catch (err) {
    setErrorCancelacion(
      err instanceof Error
        ? err.message
        : "No se pudo cancelar la renovación automática."
    );
  } finally {
    setCancelando(false);
  }
};

  // =========================
  // VISTA
  // =========================

  return (
    <PageContainer>
      <section className="finance-hub subscription-hub">

        {/* NAVEGACION */}

        <nav className="finance-hub__nav">
          <Link
            className="finance-hub__back"
            to={`/consorcios/${id}`}
          >
            <ArrowLeft size={18} />
            Mi consorcio
          </Link>

          <span className="finance-hub__brand"><BrandMark /></span>
        </nav>

        {/* ENCABEZADO */}

        <header className="finance-hub__header">
          <div className="finance-hub__header-icon">
            <CreditCard size={28} />
          </div>

          <div>
            <h1>Mi suscripción y contrato</h1>
            <p>
              Gestioná tu contratación de AURALOVI.
            </p>
          </div>
        </header>

        {/* ESTADOS */}

        {cargando && (
          <LoadingState
            message="Cargando suscripción..."
          />
        )}

        {error && (
          <div
            className="finance-hub__error"
            role="alert"
          >
            {error}
          </div>
        )}

        {!cargando && !error && suscripcion && (
          <>
            <section className="contract-pilot" aria-label="Documentación del servicio">
              <header className="contract-pilot-heading"><span className="contract-pilot-icon"><ShieldCheck size={24}/></span>
                <div><h2>Documentación del servicio</h2><p>Condiciones generales y contrato individual.</p></div>
              </header>
              <p>Consultá las condiciones generales y las propuestas individuales en esta sección. Los datos del plan y los cobros no sustituyen el contrato comercial.</p>
              <Link className="contract-pilot-legal-link" to="/legal">Centro legal y privacidad <ChevronRight size={18}/></Link>
              <Link className="contract-pilot-legal-link" to={`/consorcios/${id}/documentos`}>Biblioteca de mi consorcio <ChevronRight size={18}/></Link>
            </section>
            <OfertasConsorcio key={suscripcion.consorcio_id} consorcioId={suscripcion.consorcio_id}/>

            {/* PLAN CONTRATADO */}

            <article className="finance-hub__panel subscription-hub__plan">

              <div className="subscription-hub__plan-header">
                <span>PLAN CONTRATADO</span>

                                <span
                  className={`subscription-hub__badge subscription-hub__badge--${
                    suscripcion.estado === "ACTIVA" &&
                    !suscripcion.vigente
                      ? "vencida"
                      : suscripcion.estado.toLowerCase()
                  }`}
                >
                  {suscripcion.estado === "PENDIENTE"
                    ? "Pendiente de pago"
                    : suscripcion.estado === "ACTIVA"
                      ? suscripcion.vigente
                        ? "Activa"
                        : "Vencida"
                      : suscripcion.estado === "VENCIDA"
                        ? "Vencida"
                        : "Cancelada"}
                </span>
              </div>

              <h2>{suscripcion.plan_nombre}</h2>

              <div className="subscription-hub__price">
                <strong>
                  {formatearDinero(
                    suscripcion.precio_contratado,
                    suscripcion.moneda
                  )}
                </strong>

                <span>/ mes</span>
              </div>

              <div className="subscription-hub__details">

                <div>
                  <Building2 size={20} />

                  <span>Límite del plan</span>

                  <strong>
                    {suscripcion.limite_unidades} unidades
                  </strong>
                </div>

                <div>
                  <CalendarDays size={20} />

                  <span>Fecha de inicio</span>

                  <strong>
                    {formatearFecha(
                      suscripcion.fecha_inicio
                    )}
                  </strong>
                </div>

                <div>
                  <CalendarDays size={20} />

                  <span>Vencimiento</span>

                  <strong>
                    {formatearFecha(
                      suscripcion.fecha_vencimiento
                    )}
                  </strong>
                </div>

              </div>

              {/* VIGENCIA */}

              <div className="subscription-hub__status">
                <ShieldCheck size={20} />

                <span>
                  {suscripcion.vigente
                    ? "Tu suscripción está vigente."
                    : "Tu suscripción no está vigente."}
                </span>
              </div>

              {/* RENOVACION AUTOMATICA */}

{suscripcion.vigente && (
  <div className="subscription-hub__renewal">

    <h3>Renovación automática</h3>

    <p>
      {suscripcion.renovacion_automatica
        ? "Tu suscripción se renovará automáticamente."
        : `Tu suscripción finalizará el ${formatearFecha(
            suscripcion.fecha_vencimiento
          )}.`}
    </p>

    {suscripcion.renovacion_automatica &&
      !confirmarCancelacion && (
        <button
          type="button"
          className="subscription-hub__cancel-button"
          onClick={() => {
            setErrorCancelacion("");
            setConfirmarCancelacion(true);
          }}
        >
          Cancelar renovación automática
        </button>
      )}

    {confirmarCancelacion && (
      <div className="subscription-hub__confirmation">

        <h3>¿Querés cancelar la renovación?</h3>

        <p>
          Podrás seguir utilizando AURALOVI hasta el
          {` ${formatearFecha(
            suscripcion.fecha_vencimiento
          )}`}.
          No se realizarán nuevas renovaciones automáticas.
        </p>

        <div className="subscription-hub__confirmation-actions">

          <button
            type="button"
            className="subscription-hub__cancel-button"
            onClick={cancelarRenovacion}
            disabled={cancelando}
          >
            {cancelando
              ? "Cancelando..."
              : "Confirmar cancelación"}
          </button>

          <button
            type="button"
            className="finance-hub__back"
            disabled={cancelando}
            onClick={() => {
              setConfirmarCancelacion(false);
              setErrorCancelacion("");
            }}
          >
            Volver
          </button>

        </div>

      </div>
    )}

    {errorCancelacion && (
      <div
        className="finance-hub__error"
        role="alert"
      >
        {errorCancelacion}
      </div>
    )}

  </div>
)}

              {/* CONTRATACION Y RECONTRATACION */}

              {puedeContratar && (
                <div className="subscription-hub__checkout">
                  {puedeRecontratar && suscripcion.contratacion_disponible === true && (
                    <p>
                      Volvé a contratar tu plan para seguir
                      utilizando AURALOVI.
                    </p>
                  )}

                  {suscripcion.contratacion_disponible !== true ? (
                    <section className="contract-pilot" aria-label="Estado de contratación">
                      <header className="contract-pilot-heading">
                        <span className="contract-pilot-icon"><ShieldCheck size={25}/></span>
                        <div><h2>Contratación en preparación</h2><p>AURALOVI Consorcios</p></div>
                      </header>
                      <p>Podés consultar tu plan. Antes de habilitar la contratación recibirás las condiciones definitivas, el precio y la información de privacidad.</p>
                      <p className="contract-pilot-notice">Todavía no se pueden iniciar nuevos pagos comerciales desde AURALOVI.</p>
                      <Link className="contract-pilot-legal-link" to="/legal">Ver centro legal y de ayuda <ChevronRight size={18}/></Link>
                    </section>
                  ) : <>
                  <button
                    type="button"
                    className="consortium-hub__activation-button"
                    onClick={continuarPago}
                    disabled={contratando || verificando}
                  >
                    {contratando
                      ? "Conectando..."
                      : puedeRecontratar
                        ? "Volver a contratar"
                        : "Continuar con el pago"}
                    <ChevronRight size={18} />
                  </button>

                  <small>Pago seguro con Mercado Pago</small>
                  </>}
                  {suscripcion.simulacion_disponible && (
                    <button type="button" className="subscription-hub__cancel-button"
                      disabled={verificando || contratando} onClick={simularPago}>
                      Simular pago (demostración)
                    </button>
                  )}
                  {suscripcion.estado === "PENDIENTE" && (
                    <button type="button" className="subscription-hub__cancel-button"
                      disabled={verificando || contratando} onClick={verificarPago}>
                      {verificando ? "Verificando..." : "Verificar pago"}
                    </button>
                  )}
                </div>
              )}

              {mensajeVerificacion && <p role="status">{mensajeVerificacion}</p>}
              {errorCheckout && (
                <div
                  className="finance-hub__error"
                  role="alert"
                >
                  {errorCheckout}
                </div>
              )}

            </article>

            {/* HISTORIAL DE COBROS */}

            <div className="income-hub__list-header">

              <div>
                <h2>Historial de cobros</h2>

                <p>
                  Consultá los pagos de tu suscripción.
                </p>
              </div>

              <span className="income-hub__count">
                {cobros.length} {cobros.length === 1 ? "pago" : "pagos"}
              </span>

            </div>

            {/* HISTORIAL VACIO */}

            {cobros.length === 0 && (
              <article className="finance-hub__panel income-hub__empty">

                <div className="income-hub__movement-icon">
                  <Wallet size={25} />
                </div>

                <h3>Todavía no hay cobros</h3>

                <p>
                  Los pagos aprobados aparecerán
                  en esta sección.
                </p>

              </article>
            )}

            {/* LISTADO DE COBROS */}

            {cobros.length > 0 && (
              <article className="income-hub__group">

                <div className="income-hub__movements">

                  {cobros.map((cobro) => (
                    <div
                      key={cobro.id}
                      className="income-hub__movement"
                    >

                      <div className="income-hub__movement-icon">
                        <ReceiptText size={22} />
                      </div>

                      <div className="income-hub__movement-info">
                        <h3>Pago de suscripción</h3>

                        <span>
                          {formatearFecha(
                            cobro.fecha_aprobacion
                          )}
                        </span>
                      </div>

                      <div className="subscription-hub__payment">
                        <strong className="income-hub__amount">
                          {formatearDinero(
                            cobro.monto,
                            cobro.moneda
                          )}
                        </strong>

                        <small>Aprobado</small>
                      </div>

                    </div>
                  ))}

                </div>

              </article>
            )}

          </>
        )}

      </section>
    </PageContainer>
  );
}

export default MiSuscripcionPage;
