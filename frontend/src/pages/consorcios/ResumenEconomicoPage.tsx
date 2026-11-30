import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import {
  obtenerResumenEconomico,
  descargarInformeEconomico,
} from "../../services/api";

import type {
  ResumenEconomico,
} from "../../services/api";

import PageContainer from "../../components/ui/PageContainer";
import PageHeader from "../../components/ui/PageHeader";
import Card from "../../components/ui/Card";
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

  const [cargando, setCargando] =
    useState(true);

  const [error, setError] =
    useState("");

  const [descargando, setDescargando] =
    useState(false);

  const [errorDescarga, setErrorDescarga] =
    useState("");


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

        const data =
          await obtenerResumenEconomico(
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
  // DESCARGAR INFORME PDF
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
  // DATOS DEL DASHBOARD
  // =========================

  const recaudacion = resumen?.recaudacion;

  const historial = resumen?.historial ?? [];

  const porcentaje = Number(
    recaudacion?.porcentaje_recaudado ?? 0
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

      <section className="consortium-summary-page">

        <Link
          className="back-link"
          to={`/consorcios/${id}`}
        >
          ← Volver al consorcio
        </Link>

        <PageHeader
          title="Resumen económico"
          description="Conocé la situación económica y la evolución de tu comunidad."
        />


        {error && (
          <div className="error-message">
            {error}
          </div>
        )}


        {resumen && !error && (

          <>

            {/* =========================
                RESUMEN ACUMULADO
            ========================= */}

            <div className="consortium-summary-grid">

              <Card className="consortium-summary-card">

                <span>Ingresos acumulados</span>

                <strong>
                  {formatearDinero(
                    resumen.total_ingresos
                  )}
                </strong>

              </Card>


              <Card className="consortium-summary-card">

                <span>Gastos acumulados</span>

                <strong>
                  {formatearDinero(
                    resumen.total_gastos
                  )}
                </strong>

              </Card>


              <Card className="consortium-summary-card consortium-summary-card--balance">

                <span>Saldo disponible</span>

                <strong>
                  {formatearDinero(
                    resumen.saldo
                  )}
                </strong>

              </Card>

            </div>


            {/* =========================
                EVOLUCIÓN ECONÓMICA
            ========================= */}

            <Card className="economic-chart-card">

              <div className="economic-section-header">

                <h2>Evolución económica</h2>

                <p>
                  Ingresos y gastos de los últimos
                  seis meses.
                </p>

              </div>


              <div className="economic-chart-legend">

                <span>
                  <i className="economic-dot economic-dot--income" />
                  Ingresos
                </span>

                <span>
                  <i className="economic-dot economic-dot--expense" />
                  Gastos
                </span>

              </div>


              {historial.length > 0 ? (

                <div className="economic-chart">

                  {historial.map((periodo) => (

                    <div
                      key={`${periodo.anio}-${periodo.mes}`}
                      className="economic-chart-column"
                    >

                      <div className="economic-chart-bars">

                        <div
                          className="economic-bar economic-bar--income"
                          style={{
                            height: `${
                              Number(periodo.ingresos)
                              / maximoHistorial
                              * 100
                            }%`,
                          }}
                          title={`Ingresos: ${formatearDinero(
                            periodo.ingresos
                          )}`}
                        />

                        <div
                          className="economic-bar economic-bar--expense"
                          style={{
                            height: `${
                              Number(periodo.gastos)
                              / maximoHistorial
                              * 100
                            }%`,
                          }}
                          title={`Gastos: ${formatearDinero(
                            periodo.gastos
                          )}`}
                        />

                      </div>

                      <span className="economic-chart-label">

                        {MESES[periodo.mes - 1]
                          .slice(0, 3)}

                      </span>

                      <small>
                        {periodo.anio}
                      </small>

                    </div>

                  ))}

                </div>

              ) : (

                <p>No hay historial disponible.</p>

              )}


              <div className="economic-history-list">

                {historial.map((periodo) => (

                  <div
                    key={`${periodo.anio}-${periodo.mes}`}
                    className="economic-history-row"
                  >

                    <span>
                      {MESES[periodo.mes - 1]}{" "}
                      {periodo.anio}
                    </span>

                    <div className="economic-history-values">

                      <small>
                        Ingresos:{" "}
                        {formatearDinero(
                          periodo.ingresos
                        )}
                      </small>

                      <small>
                        Gastos:{" "}
                        {formatearDinero(
                          periodo.gastos
                        )}
                      </small>

                      <strong
                        className={
                          Number(periodo.resultado) >= 0
                            ? "economic-result--positive"
                            : "economic-result--negative"
                        }
                      >
                        {formatearDinero(
                          periodo.resultado
                        )}
                      </strong>

                    </div>

                  </div>

                ))}

              </div>

            </Card>

          </>

        )}


        {/* =========================
            RECAUDACIÓN MENSUAL
        ========================= */}

        <Card className="economic-collection-card">

          <div className="economic-section-header">

            <h2>Recaudación de expensas</h2>

            <p>
              Consultá el progreso colectivo
              de cada período.
            </p>

          </div>


          {/* SELECTOR DE PERÍODO */}

          <div className="economic-period-selector">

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


          {/* =========================
              INFORME ECONÓMICO PDF
          ========================= */}

          <div className="economic-report-actions">

            <button
              type="button"
              className="ui-button ui-button--secondary"
              disabled={
                descargando ||
                cargando ||
                !!error ||
                !resumen
              }
              onClick={descargarInforme}
            >

              {descargando
                ? "Generando informe..."
                : "Descargar informe PDF"}

            </button>

            <small>

              Informe económico de{" "}
              {MESES[mes - 1]} {anio}

            </small>

            {errorDescarga && (

              <div
                className="error-message"
                role="alert"
              >
                {errorDescarga}
              </div>

            )}

          </div>


          {/* =========================
              ESTADO DE RECAUDACIÓN
          ========================= */}

          {cargando ? (

            <LoadingState
              message="Cargando recaudación..."
            />

          ) : !error && recaudacion ? (

            <>

              {recaudacion.unidades_totales === 0 ? (

                <p>
                  No hay expensas registradas
                  para este período.
                </p>

              ) : (

                <>

                  <div className="economic-collection-progress">

                    <span>Porcentaje recaudado</span>

                    <strong>
                      {porcentaje.toLocaleString("es-AR")}%
                    </strong>

                    <div
                      className="economic-progress-track"
                      role="progressbar"
                      aria-label="Porcentaje recaudado"
                      aria-valuenow={Math.min(
                        100,
                        Math.max(0, porcentaje)
                      )}
                      aria-valuemin={0}
                      aria-valuemax={100}
                    >

                      <div
                        className="economic-progress-fill"
                        style={{
                          width: `${
                            Math.min(
                              100,
                              Math.max(0, porcentaje)
                            )
                          }%`,
                        }}
                      />

                    </div>

                  </div>


                  {/* DETALLE DE RECAUDACIÓN */}

                  <div className="economic-collection-details">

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

                      <strong className="economic-result--positive">
                        {formatearDinero(
                          recaudacion.total_recaudado
                        )}
                      </strong>

                    </div>


                    <div>

                      <span>Total pendiente</span>

                      <strong>
                        {formatearDinero(
                          recaudacion.total_pendiente
                        )}
                      </strong>

                    </div>

                  </div>


                  {/* ESTADO DE LAS UNIDADES */}

                  <div className="economic-units-grid">

                    <div>

                      <strong>
                        {recaudacion.unidades_totales}
                      </strong>

                      <span>Unidades</span>

                    </div>


                    <div>

                      <strong className="economic-result--positive">
                        {recaudacion.unidades_pagadas}
                      </strong>

                      <span>Pagadas</span>

                    </div>


                    <div>

                      <strong>
                        {recaudacion.unidades_pendientes}
                      </strong>

                      <span>Pendientes</span>

                    </div>

                  </div>

                </>

              )}

            </>

          ) : null}

        </Card>

      </section>

    </PageContainer>

  );
}


export default ResumenEconomicoPage;