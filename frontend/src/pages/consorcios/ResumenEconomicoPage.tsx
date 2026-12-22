
import "../../styles/components/finance-premium.css";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import {
  ArrowLeft,
  ChartNoAxesCombined,
  TrendingUp,
  TrendingDown,
  Wallet,
  CalendarDays,
  Download,
  Building2,
  CircleCheck,
  Clock,
  ShieldCheck,
  LoaderCircle,
} from "lucide-react";

import {
  obtenerResumenEconomico,
  descargarInformeEconomico,
} from "../../services/api";

import type {
  ResumenEconomico,
} from "../../services/api";

import PageContainer from "../../components/ui/PageContainer";
import LoadingState from "../../components/ui/LoadingState";

const MESES = [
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

function formatearDinero(valor: number | string) {
  return Number(valor).toLocaleString("es-AR", {
    style: "currency",
    currency: "ARS",
  });
}

function ResumenEconomicoPage() {
  const { id } = useParams();

  const hoy = new Date();

  const [mes, setMes] = useState(
    hoy.getMonth() + 1
  );

  const [anio, setAnio] = useState(
    hoy.getFullYear()
  );

  const [resumen, setResumen] =
    useState<ResumenEconomico | null>(null);

  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [descargando, setDescargando] = useState(false);
  const [errorDescarga, setErrorDescarga] = useState("");

  // =========================
  // CARGAR RESUMEN
  // =========================

  useEffect(() => {
    let activo = true;

    const cargarResumen = async () => {
      try {
        setCargando(true);
        setError("");
        setErrorDescarga("");

        const consorcioId = Number(id);

        if (!consorcioId) {
          throw new Error("Consorcio inválido");
        }

        const data = await obtenerResumenEconomico(
          consorcioId,
          mes,
          anio
        );

        if (activo) {
          setResumen(data);
        }
      } catch (err) {
        if (activo) {
          setError(
            err instanceof Error
              ? err.message
              : "No pudimos cargar el resumen"
          );
        }
      } finally {
        if (activo) {
          setCargando(false);
        }
      }
    };

    cargarResumen();

    return () => {
      activo = false;
    };
  }, [id, mes, anio]);

  // =========================
  // DESCARGAR INFORME
  // =========================

  const descargarInforme = async () => {
    try {
      setDescargando(true);
      setErrorDescarga("");

      await descargarInformeEconomico(
        Number(id),
        mes,
        anio
      );
    } catch (err) {
      setErrorDescarga(
        err instanceof Error
          ? err.message
          : "No pudimos descargar el informe"
      );
    } finally {
      setDescargando(false);
    }
  };

  // =========================
  // DATOS
  // =========================

  const recaudacion = resumen?.recaudacion;
  const historial = resumen?.historial ?? [];

  const porcentaje = Number(
    recaudacion?.porcentaje_recaudado ?? 0
  );

  const progreso = Math.min(
    100,
    Math.max(0, porcentaje)
  );

  const maximoHistorial = Math.max(
    1,
    ...historial.flatMap((periodo) => [
      Number(periodo.ingresos),
      Number(periodo.gastos),
    ])
  );

  const anios = Array.from(
    { length: 5 },
    (_, index) => hoy.getFullYear() - index
  );

  // =========================
  // VISTA
  // =========================

  return (
    <PageContainer>

      <section className="finance-hub">

        {/* NAVEGACIÓN */}

        <nav className="finance-hub__nav">

          <Link
            className="finance-hub__back"
            to={`/consorcios/${id}`}
          >
            <ArrowLeft size={18} />
            Mi consorcio
          </Link>

          <span className="finance-hub__brand">
            MINILOOP
          </span>

        </nav>

        {/* ENCABEZADO */}

        <header className="finance-hub__header">

          <div className="finance-hub__header-icon">
            <ChartNoAxesCombined size={28} />
          </div>

          <div>
            <h1>Resumen económico</h1>
            <p>
              Las cuentas de tu comunidad,
              siempre claras.
            </p>
          </div>

        </header>

        {error && (
          <div
            className="finance-hub__error"
            role="alert"
          >
            {error}
          </div>
        )}

        {cargando && !resumen && (
          <LoadingState
            message="Cargando resumen económico..."
          />
        )}

        {/* INDICADORES ECONÓMICOS */}

        {resumen && !error && !cargando && (

          <div className="finance-hub__metrics">

            <article className="finance-hub__metric finance-hub__metric--income">

              <div className="finance-hub__metric-icon">
                <TrendingUp size={23} />
              </div>

              <span>Ingresos acumulados</span>

              <strong>
                {formatearDinero(
                  resumen.total_ingresos
                )}
              </strong>

              <small>Dinero recibido</small>

            </article>

            <article className="finance-hub__metric finance-hub__metric--expense">

              <div className="finance-hub__metric-icon">
                <TrendingDown size={23} />
              </div>

              <span>Gastos acumulados</span>

              <strong>
                {formatearDinero(
                  resumen.total_gastos
                )}
              </strong>

              <small>Egresos registrados</small>

            </article>

            <article className="finance-hub__metric finance-hub__metric--balance">

              <div className="finance-hub__metric-icon">
                <Wallet size={23} />
              </div>

              <span>Saldo registrado</span>

              <strong
                className={
                  Number(resumen.saldo) < 0
                    ? "finance-hub__negative"
                    : undefined
                }
              >
                {formatearDinero(resumen.saldo)}
              </strong>

              <small>Ingresos menos gastos registrados</small>

            </article>

          </div>

        )}

        {/* RECAUDACIÓN MENSUAL */}

        <article className="finance-hub__panel">

          <div className="finance-hub__section-header">

            <div>
              <h2>Recaudación de expensas</h2>
              <p>
                Conocé el progreso de tu comunidad.
              </p>
            </div>

            <div className="finance-hub__period">

              <CalendarDays size={18} />

              <select
                aria-label="Mes"
                value={mes}
                disabled={descargando}
                onChange={(event) =>
                  setMes(Number(event.target.value))
                }
              >
                {MESES.map((nombre, index) => (
                  <option
                    key={nombre}
                    value={index + 1}
                  >
                    {nombre}
                  </option>
                ))}
              </select>

              <select
                aria-label="Año"
                value={anio}
                disabled={descargando}
                onChange={(event) =>
                  setAnio(Number(event.target.value))
                }
              >
                {anios.map((valor) => (
                  <option
                    key={valor}
                    value={valor}
                  >
                    {valor}
                  </option>
                ))}
              </select>

            </div>

          </div>

          {cargando ? (

            <LoadingState
              message="Cargando recaudación..."
            />

          ) : !error && recaudacion ? (

            recaudacion.unidades_totales === 0 ? (

              <div className="finance-hub__empty">
                <CalendarDays size={28} />
                <p>
                  No hay expensas registradas
                  para este período.
                </p>
              </div>

            ) : (

              <>

                <div className="finance-hub__progress-header">

                  <div>
                    <span>Progreso de recaudación</span>
                    <strong>
                      {porcentaje.toLocaleString("es-AR")}%
                    </strong>
                  </div>

                  <span className="finance-hub__progress-caption">
                    {MESES[mes - 1]} {anio}
                  </span>

                </div>

                <div
                  className="finance-hub__progress-track"
                  role="progressbar"
                  aria-label="Porcentaje recaudado"
                  aria-valuenow={progreso}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >

                  <div
                    className="finance-hub__progress-fill"
                    style={{
                      width: `${progreso}%`,
                    }}
                  />

                </div>

                {/* IMPORTES */}

                <div className="finance-hub__amounts">

                  <div>
                    <span>Total liquidado</span>
                    <strong>
                      {formatearDinero(
                        recaudacion.total_liquidado
                      )}
                    </strong>
                  </div>

                  <div>
                    <span>Total recaudado</span>
                    <strong className="finance-hub__positive">
                      {formatearDinero(
                        recaudacion.total_recaudado
                      )}
                    </strong>
                  </div>

                  <div>
                    <span>Total pendiente</span>
                    <strong className="finance-hub__pending">
                      {formatearDinero(
                        recaudacion.total_pendiente
                      )}
                    </strong>
                  </div>

                </div>

                {/* UNIDADES */}

                <div className="finance-hub__units">

                  <div>
                    <Building2 size={22} />
                    <strong>
                      {recaudacion.unidades_totales}
                    </strong>
                    <span>Unidades</span>
                  </div>

                  <div className="finance-hub__unit--paid">
                    <CircleCheck size={22} />
                    <strong>
                      {recaudacion.unidades_pagadas}
                    </strong>
                    <span>Pagadas</span>
                  </div>

                  <div className="finance-hub__unit--pending">
                    <Clock size={22} />
                    <strong>
                      {recaudacion.unidades_pendientes}
                    </strong>
                    <span>Pendientes</span>
                  </div>

                </div>

              </>

            )

          ) : null}

          {/* INFORME PDF */}

          <div className="finance-hub__report">

            <div>
              <h3>Informe económico</h3>
              <p>
                {MESES[mes - 1]} {anio}
                {" · "}Informe mensual · PDF · ARS
              </p>
            </div>

            <button
              type="button"
              className="finance-hub__button"
              disabled={
                descargando ||
                cargando ||
                !!error ||
                !resumen
              }
              onClick={descargarInforme}
            >

              {descargando ? (
                <LoaderCircle
                  size={18}
                  className="finance-hub__spinner"
                />
              ) : (
                <Download size={18} />
              )}

              {descargando
                ? "Generando..."
                : "Descargar PDF"}

            </button>

          </div>

          {errorDescarga && (
            <div
              className="finance-hub__error"
              role="alert"
            >
              {errorDescarga}
            </div>
          )}

        </article>

        {/* EVOLUCIÓN ECONÓMICA */}

        {resumen && !error && (

          <article className="finance-hub__panel">

            <div className="finance-hub__section-header">

              <div>
                <h2>Evolución económica</h2>
                <p>
                  Ingresos y gastos de los últimos
                  seis meses.
                </p>
              </div>

              <div className="finance-hub__legend">
                <span>
                  <i className="finance-hub__dot--income" />
                  Ingresos
                </span>

                <span>
                  <i className="finance-hub__dot--expense" />
                  Gastos
                </span>
              </div>

            </div>

            {historial.length > 0 ? (

              <div className="finance-hub__chart">

                <div className="finance-hub__axis">

                  {[1, 0.75, 0.5, 0.25, 0].map(
                    (factor) => (
                      <span key={factor}>
                        {new Intl.NumberFormat("es-AR", {
                          notation: "compact",
                          maximumFractionDigits: 1,
                        }).format(
                          maximoHistorial * factor
                        )}
                      </span>
                    )
                  )}

                </div>

                <div className="finance-hub__chart-columns">

                  {historial.map((periodo) => (

                    <div
                      key={`${periodo.anio}-${periodo.mes}`}
                      className="finance-hub__chart-column"
                    >

                      <div className="finance-hub__bars">

                        <div
                          className="finance-hub__bar finance-hub__bar--income"
                          style={{
                            height: `${
                              Number(periodo.ingresos) /
                              maximoHistorial * 100
                            }%`,
                          }}
                          title={`Ingresos: ${formatearDinero(
                            periodo.ingresos
                          )}`}
                        />

                        <div
                          className="finance-hub__bar finance-hub__bar--expense"
                          style={{
                            height: `${
                              Number(periodo.gastos) /
                              maximoHistorial * 100
                            }%`,
                          }}
                          title={`Gastos: ${formatearDinero(
                            periodo.gastos
                          )}`}
                        />

                      </div>

                      <div className="finance-hub__chart-label">

                        <strong>
                          {MESES[periodo.mes - 1].slice(0, 3)}
                        </strong>

                        <small>{periodo.anio}</small>

                      </div>

                    </div>

                  ))}

                </div>

              </div>

            ) : (

              <div className="finance-hub__empty">
                No hay historial disponible.
              </div>

            )}

            {/* HISTORIAL DETALLADO */}

            {historial.length > 0 && (

              <details className="finance-hub__history">

                <summary>
                  Ver detalle de los períodos
                </summary>

                <div className="finance-hub__history-list">

                  {historial.map((periodo) => (

                    <div
                      key={`${periodo.anio}-${periodo.mes}`}
                      className="finance-hub__history-row"
                    >

                      <h3>
                        {MESES[periodo.mes - 1]}{" "}
                        {periodo.anio}
                      </h3>

                      <div>
                        <span>Ingresos</span>
                        <strong className="finance-hub__positive">
                          {formatearDinero(periodo.ingresos)}
                        </strong>
                      </div>

                      <div>
                        <span>Gastos</span>
                        <strong className="finance-hub__negative">
                          {formatearDinero(periodo.gastos)}
                        </strong>
                      </div>

                      <div>
                        <span>Resultado</span>
                        <strong
                          className={
                            Number(periodo.resultado) >= 0
                              ? "finance-hub__positive"
                              : "finance-hub__negative"
                          }
                        >
                          {formatearDinero(periodo.resultado)}
                        </strong>
                      </div>

                    </div>

                  ))}

                </div>

              </details>

            )}

          </article>

        )}

        {/* TRANSPARENCIA */}

        <footer className="finance-hub__footer">

          <ShieldCheck size={22} />

          <div>
            <strong>Transparencia para tu comunidad</strong>
            <p>
              Consultá la información económica colectiva
              sin exponer datos personales de los vecinos.
            </p>
          </div>

        </footer>

      </section>

    </PageContainer>
  );
}

export default ResumenEconomicoPage;
