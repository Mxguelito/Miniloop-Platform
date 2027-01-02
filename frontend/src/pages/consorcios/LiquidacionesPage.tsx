import BrandMark from "../../components/branding/BrandMark";

import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import {
  ArrowLeft,
  Files,
  CalendarDays,
  ClipboardList,
  Wallet,
  CheckCircle2,
  ChevronRight,
  ShieldCheck,
  AlertCircle,
  FileText,
} from "lucide-react";

import {
  listarLiquidaciones,
} from "../../services/api";

import type {
  Liquidacion,
} from "../../services/api";

import PageContainer from "../../components/ui/PageContainer";
import LoadingState from "../../components/ui/LoadingState";
import StatusBadge from "../../components/ui/StatusBadge";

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

const formatearMonto = (monto: number) =>
  monto.toLocaleString("es-AR", {
    style: "currency",
    currency: "ARS",
  });

const formatearFecha = (fecha: string) =>
  new Date(
    `${fecha.slice(0, 10)}T00:00:00`
  ).toLocaleDateString("es-AR");

function LiquidacionesPage() {

  const { id } = useParams();

  const [liquidaciones, setLiquidaciones] =
    useState<Liquidacion[]>([]);

  const [cargando, setCargando] =
    useState(true);

  const [error, setError] =
    useState("");

  // =========================
  // CARGAR LIQUIDACIONES
  // =========================

  useEffect(() => {

    let activo = true;

    const cargarLiquidaciones = async () => {

      try {

        setCargando(true);
        setError("");
        setLiquidaciones([]);

        const consorcioId = Number(id);

        if (!consorcioId) {
          throw new Error("Consorcio inválido.");
        }

        const data =
          await listarLiquidaciones(consorcioId);

        if (activo) {

          setLiquidaciones(
            [...data].sort(
              (a, b) =>
                b.anio - a.anio ||
                b.mes - a.mes
            )
          );

        }

      } catch (err) {

        if (activo) {

          setError(
            err instanceof Error
              ? err.message
              : "No pudimos cargar las liquidaciones."
          );

        }

      } finally {

        if (activo) {
          setCargando(false);
        }

      }

    };

    void cargarLiquidaciones();

    return () => {
      activo = false;
    };

  }, [id]);

  // =========================
  // INDICADORES
  // =========================

  const totalLiquidado =
    liquidaciones.reduce(
      (total, liquidacion) =>
        total + Number(liquidacion.total_gastos),
      0
    );

  // =========================
  // VISTA
  // =========================

  return (

    <PageContainer>

      <section className="finance-hub liquidations-hub">

        {/* NAVEGACIÓN */}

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

          <div className="finance-hub__header-icon expenses-hub__header-icon">

            <Files size={28} />

          </div>

          <div>

            <h1>Liquidaciones</h1>

            <p>
              Historial de liquidaciones y rendiciones de cuentas de tu comunidad.
            </p>

          </div>

        </header>

        {/* ESTADOS */}

        {cargando ? (

          <LoadingState
            message="Cargando liquidaciones..."
          />

        ) : error ? (

          <div
            className="liquidations-hub__error"
            role="alert"
          >

            <AlertCircle size={21} />

            <span>{error}</span>

          </div>

        ) : (

          <>

            {/* INDICADORES */}

            <div className="liquidations-hub__stats">

              <article className="liquidations-hub__stat">

                <div className="liquidations-hub__icon">

                  <ClipboardList size={23} />

                </div>

                <div>

                  <span>
                    Liquidaciones generadas
                  </span>

                  <strong>
                    {liquidaciones.length}
                  </strong>

                </div>

              </article>

              <article className="liquidations-hub__stat">

                <div className="liquidations-hub__icon">

                  <Wallet size={23} />

                </div>

                <div>

                  <span>
                    Total histórico liquidado
                  </span>

                  <strong>
                    {formatearMonto(totalLiquidado)}
                  </strong>

                </div>

              </article>

            </div>

            {/* HISTORIAL */}

            <div className="liquidations-hub__section-heading">

              <h2>Historial de períodos</h2>

              <span>

                {liquidaciones.length}{" "}

                {liquidaciones.length === 1
                  ? "registro"
                  : "registros"}

              </span>

            </div>

            {liquidaciones.length === 0 ? (

              <div className="liquidations-hub__empty">

                <div className="liquidations-hub__icon">

                  <FileText size={26} />

                </div>

                <h3>
                  Todavía no hay liquidaciones
                </h3>

                <p>
                  Cuando se genere una liquidación
                  aparecerá en este historial.
                </p>

              </div>

            ) : (

              <div className="liquidations-hub__list">

                {liquidaciones.map((liquidacion) => (

                  <article
                    key={liquidacion.id}
                    className="liquidations-hub__card"
                  >

                    {/* PERÍODO */}

                    <div className="liquidations-hub__card-header">

                      <div className="liquidations-hub__identity">

                        <div className="liquidations-hub__icon">

                          <CalendarDays size={24} />

                        </div>

                        <div>

                          <h3>

                            {MESES[liquidacion.mes]}{" "}

                            {liquidacion.anio}

                          </h3>

                          <span>

                            Generada el{" "}

                            {formatearFecha(
                              liquidacion.fecha_generacion
                            )}

                          </span>

                        </div>

                      </div>

                      {liquidacion.estado === "GENERADA" ? (

                        <span className="liquidations-hub__status">

                          <CheckCircle2 size={15} />

                          Generada

                        </span>

                      ) : (

                        <StatusBadge
                          status={liquidacion.estado}
                        />

                      )}

                    </div>

                    {/* IMPORTE Y ACCIONES */}

                    <div className="liquidations-hub__card-footer">

                      <div className="liquidations-hub__amount">

                        <span>Total liquidado</span>

                        <strong>

                          {formatearMonto(
                            Number(liquidacion.total_gastos)
                          )}

                        </strong>

                      </div>

                      <Link
                        className="liquidations-hub__detail"
                        to={`/consorcios/${id}/liquidaciones/${liquidacion.id}`}
                      >

                        {liquidacion.estado === "CERRADA" ? "Ver cierre y PDF" : "Ver detalle"}

                        <ChevronRight size={18} />

                      </Link>

                    </div>

                  </article>

                ))}

              </div>

            )}

          </>

        )}

        {/* FOOTER */}

        <footer className="finance-hub__footer">

          <ShieldCheck size={22} />

          <div>

            <strong>
              Administración transparente
            </strong>

            <p>
              Todos tus períodos organizados
              en un solo lugar.
            </p>

          </div>

        </footer>

      </section>

    </PageContainer>

  );

}

export default LiquidacionesPage;
