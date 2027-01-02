import BrandMark from "../../components/branding/BrandMark";
import PaymentEvidence from "../../components/ui/PaymentEvidence";

import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import {
  ArrowLeft,
  Wallet,
  Clock,
  CheckCircle2,
  CalendarDays,
  Receipt,
  Download,
  Building2,
  X,
} from "lucide-react";

import {
  listarMisExpensas,
  obtenerComprobantePago,
  descargarComprobantePagoPdf,
} from "../../services/api";

import type { Expensa } from "../../services/api";

import PageContainer from "../../components/ui/PageContainer";
import LoadingState from "../../components/ui/LoadingState";

const MESES = [
  "",
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
];

type ComprobantePago = Awaited<
  ReturnType<typeof obtenerComprobantePago>
>;

const formatearMoneda = (monto: number) =>
  monto.toLocaleString("es-AR", {
    style: "currency",
    currency: "ARS",
  });

const formatearFecha = (fecha: string) => {
  const [anio, mes, dia] = fecha.slice(0, 10).split("-");
  return `${dia}/${mes}/${anio}`;
};

function MisExpensasPage() {
  const { id } = useParams();

  const [expensas, setExpensas] =
    useState<Expensa[]>([]);

  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  const [consultandoComprobante, setConsultandoComprobante] =
    useState<number | null>(null);

  const [descargandoComprobante, setDescargandoComprobante] =
    useState<number | null>(null);

  const [comprobante, setComprobante] =
    useState<ComprobantePago | null>(null);

  const [expensaSeleccionada, setExpensaSeleccionada] =
    useState<number | null>(null);

  // =========================
  // CARGAR EXPENSAS
  // =========================

  useEffect(() => {
    const cargar = async () => {
      try {
        setCargando(true);
        setError("");
        setExpensas([]);
        setComprobante(null);
        setExpensaSeleccionada(null);

        const consorcioId = Number(id);

        if (!consorcioId) {
          setError("Consorcio inválido");
          return;
        }

        const data =
          await listarMisExpensas(consorcioId);

        setExpensas(data);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "No se pudieron cargar las expensas."
        );
      } finally {
        setCargando(false);
      }
    };

    cargar();
  }, [id]);

  // =========================
  // INDICADORES
  // =========================

  const pendientes = expensas.filter(
    (expensa) => expensa.estado === "PENDIENTE"
  );

  const pagadas = expensas.filter(
    (expensa) => expensa.estado === "PAGADA"
  );

  const totalPendiente = pendientes.reduce(
    (total, expensa) =>
      total + Number(expensa.capital_pendiente ?? expensa.monto),
    0
  );

  const totalPagado = expensas.reduce(
    (total, expensa) =>
      total + Number(expensa.capital_pagado ?? (expensa.estado === "PAGADA" ? expensa.monto : 0)),
    0
  );

  // =========================
  // VER COMPROBANTE
  // =========================

  const verComprobante = async (
    expensaId: number
  ) => {
    if (consultandoComprobante !== null) return;

    try {
      setError("");

      const consorcioId = Number(id);

      if (!consorcioId) {
        setError("Consorcio inválido");
        return;
      }

      setConsultandoComprobante(expensaId);

      const data = await obtenerComprobantePago(
        consorcioId,
        expensaId
      );

      setComprobante(data);
      setExpensaSeleccionada(expensaId);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo obtener el comprobante."
      );
    } finally {
      setConsultandoComprobante(null);
    }
  };

  // =========================
  // DESCARGAR PDF
  // =========================

  const descargarComprobante = async (
    expensaId: number
  ) => {
    if (descargandoComprobante !== null) return;

    try {
      setError("");

      const consorcioId = Number(id);

      if (!consorcioId) {
        setError("Consorcio inválido");
        return;
      }

      setDescargandoComprobante(expensaId);

      await descargarComprobantePagoPdf(
        consorcioId,
        expensaId
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo descargar el comprobante."
      );
    } finally {
      setDescargandoComprobante(null);
    }
  };

  // =========================
  // CARGANDO
  // =========================

  if (cargando) {
    return (
      <PageContainer>
        <LoadingState message="Cargando tus expensas..." />
      </PageContainer>
    );
  }

  // =========================
  // VISTA
  // =========================

  return (
    <PageContainer>
      <section className="my-expenses-hub">

        {/* NAVEGACIÓN */}

        <nav className="my-expenses-hub__nav">
          <Link
            className="my-expenses-hub__back"
            to={`/consorcios/${id}`}
          >
            <ArrowLeft size={18} />
            Mi consorcio
          </Link>

          <span className="my-expenses-hub__brand"><BrandMark /></span>
        </nav>

        {/* ENCABEZADO */}

        <header className="my-expenses-hub__header">
          <div className="my-expenses-hub__header-icon">
            <Wallet size={27} />
          </div>

          <div>
            <h1>Mis expensas</h1>
            <p>
              Consultá tus pagos y comprobantes.
            </p>
          </div>
        </header>

        {error && (
          <div
            className="my-expenses-hub__error"
            role="alert"
          >
            {error}
          </div>
        )}

        {/* INDICADORES ECONÓMICOS */}

        {expensas.length > 0 && (
          <div className="my-expenses-hub__summary">

            <article className="my-expenses-hub__metric my-expenses-hub__metric--pending">

              <div className="my-expenses-hub__metric-heading">
                <Clock size={20} />
                <span>Expensas pendientes</span>
              </div>

              <strong>
                {formatearMoneda(totalPendiente)}
              </strong>

              <p>
                {pendientes.length} expensa(s) pendiente(s)
              </p>

            </article>

            <article className="my-expenses-hub__metric my-expenses-hub__metric--paid">

              <div className="my-expenses-hub__metric-heading">
                <CheckCircle2 size={20} />
                <span>Total pagado</span>
              </div>

              <strong>
                {formatearMoneda(totalPagado)}
              </strong>

              <p>
                {pagadas.length} expensa(s) pagada(s)
              </p>

            </article>

          </div>
        )}

        {/* HISTORIAL */}

        <section className="my-expenses-hub__history">

          <div className="my-expenses-hub__section-heading">
            <Receipt size={21} />
            <h2>Historial de expensas</h2>

            <span className="my-expenses-hub__count">
              {expensas.length}
            </span>
          </div>

          {!error && expensas.length === 0 && (
            <div className="my-expenses-hub__empty">

              <div className="my-expenses-hub__empty-icon">
                <Wallet size={32} />
              </div>

              <h3>No tenés expensas registradas</h3>

              <p>
                Las expensas correspondientes a tu
                unidad aparecerán acá.
              </p>

            </div>
          )}

          <div className="my-expenses-hub__list">

            {expensas.map((expensa) => {
              const estaPagada =
                expensa.estado === "PAGADA";

              const estaPendiente =
                expensa.estado === "PENDIENTE";

              return (
                <article
                  key={expensa.id}
                  className="my-expenses-hub__card"
                >

                  <div className="my-expenses-hub__card-main">

                    <div className="my-expenses-hub__period">

                      <div className="my-expenses-hub__period-icon">
                        <CalendarDays size={23} />
                      </div>

                      <div>
                        <h3>
                          {expensa.mes
                            ? MESES[expensa.mes]
                            : "Sin período"}{" "}
                          {expensa.anio ?? ""}
                        </h3>

                        <span className="my-expenses-hub__unit">
                          <Building2 size={14} />

                          Unidad{" "}
                          {expensa.unidad_identificador}
                        </span>
                      </div>

                    </div>

                    <div className="my-expenses-hub__amount">

                      <strong>
                        {formatearMoneda(
                          Number(expensa.monto)
                        )}
                      </strong>

                      <span
                        className={`my-expenses-hub__status ${
                          estaPagada
                            ? "my-expenses-hub__status--paid"
                            : estaPendiente
                              ? "my-expenses-hub__status--pending"
                              : ""
                        }`}
                      >
                        {estaPagada ? (
                          <>
                            <CheckCircle2 size={14} />
                            Pagada
                          </>
                        ) : estaPendiente ? (
                          <>
                            <Clock size={14} />
                            Pendiente de pago
                          </>
                        ) : (
                          expensa.estado
                        )}
                      </span>

                    </div>

                  </div>

                  {estaPendiente && <p>Saldo de capital pendiente: <strong>{formatearMoneda(Number(expensa.capital_pendiente ?? expensa.monto))}</strong></p>}
                  <PaymentEvidence key={expensa.id} consorcio={Number(id)} expensa={expensa.id} pagada={estaPagada} />
                  {/* ACCIONES DE PAGO */}

                  {estaPagada && (
                    <div className="my-expenses-hub__card-footer">

                      <div className="my-expenses-hub__payment-date">
                        <CheckCircle2 size={16} />

                        {expensa.fecha_pago
                          ? `Pagada el ${formatearFecha(
                              expensa.fecha_pago
                            )}`
                          : "Pago registrado"}
                      </div>

                      <div className="my-expenses-hub__actions">

                        <button
                          type="button"
                          className="my-expenses-hub__button my-expenses-hub__button--secondary"
                          onClick={() =>
                            verComprobante(expensa.id)
                          }
                          disabled={
                            consultandoComprobante !== null
                          }
                        >
                          <Receipt size={16} />

                          {consultandoComprobante ===
                          expensa.id
                            ? "Cargando..."
                            : "Ver comprobante"}
                        </button>

                        <button
                          type="button"
                          className="my-expenses-hub__button"
                          onClick={() =>
                            descargarComprobante(expensa.id)
                          }
                          disabled={
                            descargandoComprobante !== null
                          }
                        >
                          <Download size={16} />

                          {descargandoComprobante ===
                          expensa.id
                            ? "Descargando..."
                            : "Descargar PDF"}
                        </button>

                      </div>

                    </div>
                  )}

                  {/* COMPROBANTE INTEGRADO */}

                  {comprobante &&
                    expensaSeleccionada === expensa.id && (
                      <section
                        className="my-expenses-hub__receipt"
                        aria-label="Comprobante de pago"
                      >

                        <div className="my-expenses-hub__receipt-header">

                          <div>
                            <BrandMark variant="horizontal" className="auralovi-mark--receipt" />
                            <h3>Comprobante de pago</h3>
                          </div>

                          <button
                            type="button"
                            className="my-expenses-hub__close"
                            aria-label="Cerrar comprobante"
                            onClick={() => {
                              setComprobante(null);
                              setExpensaSeleccionada(null);
                            }}
                          >
                            <X size={20} />
                          </button>

                        </div>

                        <div className="my-expenses-hub__receipt-total">
                          <CheckCircle2 size={30} />

                          <strong>
                            {formatearMoneda(
                              Number(comprobante.monto)
                            )}
                          </strong>

                          <span>Pago registrado</span>
                        </div>

                        <dl className="my-expenses-hub__receipt-details">

                          <div>
                            <dt>Comprobante</dt>
                            <dd>
                              {comprobante.comprobante_id}
                            </dd>
                          </div>

                          <div>
                            <dt>Consorcio</dt>
                            <dd>
                              {comprobante.consorcio_nombre}
                            </dd>
                          </div>

                          <div>
                            <dt>Unidad</dt>
                            <dd>
                              {comprobante.unidad_identificador}
                            </dd>
                          </div>

                          <div>
                            <dt>Período</dt>
                            <dd>
                              {MESES[comprobante.mes]}{" "}
                              {comprobante.anio}
                            </dd>
                          </div>

                          <div>
                            <dt>Fecha de pago</dt>
                            <dd>
                              {formatearFecha(
                                comprobante.fecha_pago
                              )}
                            </dd>
                          </div>

                          <div>
                            <dt>Estado</dt>
                            <dd>{comprobante.estado}</dd>
                          </div>

                        </dl>

                      </section>
                    )}

                </article>
              );
            })}

          </div>

        </section>

      </section>
    </PageContainer>
  );
}

export default MisExpensasPage;
