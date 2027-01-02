import BrandMark from "../../components/branding/BrandMark";

import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import {
  ArrowLeft,
  CalendarDays,
  Wallet,
  ClipboardList,
  CheckCircle2,
  Clock,
  Building2,
  ShieldCheck,
  AlertCircle,
  FileText,
} from "lucide-react";

import {
  obtenerDetalleLiquidacion,
} from "../../services/api";

import type {
  LiquidacionDetalle,
} from "../../services/api";

import PageContainer from "../../components/ui/PageContainer";
import LoadingState from "../../components/ui/LoadingState";
import StatusBadge from "../../components/ui/StatusBadge";
import LiquidationClosure from "../../components/ui/LiquidationClosure";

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

const formatearMoneda = (monto: number) =>
  monto.toLocaleString("es-AR", {
    style: "currency",
    currency: "ARS",
  });

function LiquidacionDetallePage() {

  const { id, liquidacionId } = useParams();

  const [liquidacion, setLiquidacion] =
    useState<LiquidacionDetalle | null>(null);

  const [cargando, setCargando] =
    useState(true);

  const [error, setError] =
    useState("");

  // =========================
  // CARGAR DETALLE
  // =========================

  useEffect(() => {

    let activo = true;

    const cargarDetalle = async () => {

      try {

        setCargando(true);
        setError("");
        setLiquidacion(null);

        const consorcioId = Number(id);
        const liquidacionNumero = Number(liquidacionId);

        if (
          !Number.isInteger(consorcioId) ||
          consorcioId <= 0 ||
          !Number.isInteger(liquidacionNumero) ||
          liquidacionNumero <= 0
        ) {
          throw new Error("Liquidación inválida.");
        }

        const data =
          await obtenerDetalleLiquidacion(
            consorcioId,
            liquidacionNumero
          );

        if (activo) {
          setLiquidacion(data);
        }

      } catch (err) {

        if (activo) {

          setError(
            err instanceof Error
              ? err.message
              : "No se pudo cargar la liquidación."
          );

        }

      } finally {

        if (activo) {
          setCargando(false);
        }

      }

    };

    void cargarDetalle();

    return () => {
      activo = false;
    };

  }, [id, liquidacionId]);

  // =========================
  // INDICADORES
  // =========================

  const expensas = liquidacion?.expensas ?? [];

  const totalLiquidado =
    Number(liquidacion?.total_gastos ?? 0);

  const totalExpensas =
    expensas.reduce(
      (total, expensa) =>
        total + Number(expensa.monto),
      0
    );

  const totalCobrado =
    expensas
      .filter(
        (expensa) => expensa.estado === "PAGADA"
      )
      .reduce(
        (total, expensa) =>
          total + Number(expensa.monto),
        0
      );

  const totalPendiente =
    totalExpensas - totalCobrado;

  const indicadores = [
    {
      titulo: "Total liquidado",
      monto: totalLiquidado,
      icono: Wallet,
      variante: "default",
    },
    {
      titulo: "Expensas consultadas",
      monto: totalExpensas,
      icono: ClipboardList,
      variante: "default",
    },
    {
      titulo: "Expensas pagadas",
      monto: totalCobrado,
      icono: CheckCircle2,
      variante: "paid",
    },
    {
      titulo: "Expensas no pagadas en su totalidad",
      monto: totalPendiente,
      icono: Clock,
      variante: "pending",
    },
  ];

  // =========================
  // VISTA
  // =========================

  return (

    <PageContainer>

      <section className="finance-hub liquidations-hub liquidation-detail-hub">

        {/* NAVEGACIÓN */}

        <nav className="finance-hub__nav">

          <Link
            className="finance-hub__back"
            to={`/consorcios/${id}/liquidaciones`}
          >

            <ArrowLeft size={18} />

            Liquidaciones

          </Link>

          <span className="finance-hub__brand"><BrandMark /></span>

        </nav>

        {/* ENCABEZADO */}

        <header className="finance-hub__header liquidation-detail-hub__header">

          <div className="finance-hub__header-icon expenses-hub__header-icon">

            <CalendarDays size={28} />

          </div>

          <div className="liquidation-detail-hub__heading">

            <span className="liquidation-detail-hub__eyebrow">

              DETALLE DE LIQUIDACIÓN

            </span>

            <h1>

              {liquidacion
                ? `${MESES[liquidacion.mes]} ${liquidacion.anio}`
                : "Detalle de liquidación"}

            </h1>

            <p>
              Resumen de las expensas del período.
            </p>

          </div>

          {liquidacion && (

            <div className="liquidation-detail-hub__header-status">

              {liquidacion.estado === "GENERADA" ? (

                <span className="liquidations-hub__status">

                  <CheckCircle2 size={16} />

                  Generada

                </span>

              ) : (

                <StatusBadge
                  status={liquidacion.estado}
                />

              )}

            </div>

          )}

        </header>

        {/* ESTADOS */}

        {cargando ? (

          <LoadingState
            message="Cargando liquidación..."
          />

        ) : error || !liquidacion ? (

          <div
            className="liquidations-hub__error"
            role="alert"
          >

            <AlertCircle size={21} />

            <span>
              {error || "Liquidación no encontrada."}
            </span>

          </div>

        ) : (

          <>

            <LiquidationClosure key={liquidacion.id} consorcioId={Number(id)} liquidacionId={liquidacion.id} estado={liquidacion.estado} mes={liquidacion.mes} anio={liquidacion.anio} onClosed={() => setLiquidacion(prev => prev ? {...prev, estado: "CERRADA"} : prev)} />
            {liquidacion.estado === "CERRADA" && <p>Los indicadores siguientes muestran el estado actual de las expensas. El PDF conserva el estado histórico al cierre.</p>}
            {/* INDICADORES */}

            <div className="liquidation-detail-hub__stats">

              {indicadores.map((indicador) => {

                const Icono = indicador.icono;

                return (

                  <article
                    key={indicador.titulo}
                    className={
                      `liquidation-detail-hub__stat ` +
                      `liquidation-detail-hub__stat--${indicador.variante}`
                    }
                  >

                    <div className="liquidation-detail-hub__stat-icon">

                      <Icono size={23} />

                    </div>

                    <span>
                      {indicador.titulo}
                    </span>

                    <strong>
                      {formatearMoneda(indicador.monto)}
                    </strong>

                  </article>

                );

              })}

            </div>

            {/* EXPENSAS DEL PERÍODO */}

            <section className="liquidation-detail-hub__expenses">

              <div className="liquidation-detail-hub__expenses-heading">

                <div>

                  <h2>
                    Expensas del período
                  </h2>

                  <p>
                    Detalle disponible según tus permisos.
                  </p>

                </div>

                <span className="liquidation-detail-hub__count">

                  {expensas.length}{" "}

                  {expensas.length === 1
                    ? "expensa"
                    : "expensas"}

                </span>

              </div>

              {expensas.length === 0 ? (

                <div className="liquidations-hub__empty">

                  <div className="liquidations-hub__icon">

                    <FileText size={26} />

                  </div>

                  <h3>
                    No hay expensas disponibles
                  </h3>

                  <p>
                    No encontramos expensas para consultar.
                  </p>

                </div>

              ) : (

                <div className="liquidation-detail-hub__list">

                  {expensas.map((expensa) => (

                    <article
                      key={expensa.id}
                      className="liquidation-detail-hub__expense"
                    >

                      <div className="liquidation-detail-hub__unit">

                        <div className="liquidations-hub__icon">

                          <Building2 size={22} />

                        </div>

                        <div>

                          <span>Unidad</span>

                          <h3>
                            {expensa.unidad_identificador}
                          </h3>

                        </div>

                      </div>

                      <div className="liquidation-detail-hub__amount">

                        <span>Importe de expensa</span>

                        <strong>

                          {formatearMoneda(
                            Number(expensa.monto)
                          )}

                        </strong>

                      </div>

                      <div className="liquidation-detail-hub__expense-status">

                        {expensa.estado === "PAGADA" ? (

                          <span className="liquidation-detail-hub__badge liquidation-detail-hub__badge--paid">

                            <CheckCircle2 size={15} />

                            Pagada

                          </span>

                        ) : expensa.estado === "PENDIENTE" ? (

                          <span className="liquidation-detail-hub__badge liquidation-detail-hub__badge--pending">

                            <Clock size={15} />

                            Pendiente de pago

                          </span>

                        ) : (

                          <StatusBadge
                            status={expensa.estado}
                          />

                        )}

                      </div>

                    </article>

                  ))}

                </div>

              )}

            </section>

          </>

        )}

        {/* FOOTER */}

        <footer className="finance-hub__footer">

          <ShieldCheck size={22} />

          <div>

            <strong>
              Información transparente
            </strong>

            <p>
              Los indicadores de expensas corresponden
              a los registros que podés consultar.
              Los importes pendientes representan el
              valor nominal de las expensas no pagadas
              en su totalidad.
            </p>

          </div>

        </footer>

      </section>

    </PageContainer>

  );

}

export default LiquidacionDetallePage;
