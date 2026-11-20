
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import PageContainer from "../../components/ui/PageContainer";
import PageHeader from "../../components/ui/PageHeader";
import Card from "../../components/ui/Card";

import PedidosBoxplotChart from "./PedidosBoxplotChart";
import PedidosFrecuenciasChart from "./PedidosFrecuenciasChart";

import {
  obtenerAnalyticsResumen,
  obtenerPedidosPorEstado,
  obtenerEstadisticasImportes,
  obtenerPedidosPorDia,
  obtenerPedidosBoxplot,
  obtenerPedidosFrecuencias,
  type AnalyticsResumen,
  type PedidosPorEstadoResponse,
  type EstadisticasImportes,
  type PedidosPorDiaResponse,
  type PedidosBoxplot,
  type PedidosFrecuencias,
} from "../../services/api";

export default function AdminDashboardPage() {
  // =========================
  // ESTADOS
  // =========================

  const [resumen, setResumen] =
    useState<AnalyticsResumen | null>(null);

  const [pedidosPorEstado, setPedidosPorEstado] =
    useState<PedidosPorEstadoResponse | null>(null);

  const [estadisticasImportes, setEstadisticasImportes] =
    useState<EstadisticasImportes | null>(null);

  const [pedidosPorDia, setPedidosPorDia] =
    useState<PedidosPorDiaResponse | null>(null);

  const [boxplot, setBoxplot] =
    useState<PedidosBoxplot | null>(null);

  const [frecuencias, setFrecuencias] =
    useState<PedidosFrecuencias | null>(null);

  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // =========================
  // CARGAR ESTADÍSTICAS
  // =========================

  useEffect(() => {
    let activo = true;

    async function cargarEstadisticas() {
      try {
        const [
          datosResumen,
          datosPedidos,
          datosImportes,
          datosPorDia,
          datosBoxplot,
          datosFrecuencias,
        ] = await Promise.all([
          obtenerAnalyticsResumen(),
          obtenerPedidosPorEstado(),
          obtenerEstadisticasImportes(),
          obtenerPedidosPorDia(),
          obtenerPedidosBoxplot(),
          obtenerPedidosFrecuencias(),
        ]);

        if (!activo) return;

        setResumen(datosResumen);
        setPedidosPorEstado(datosPedidos);
        setEstadisticasImportes(datosImportes);
        setPedidosPorDia(datosPorDia);
        setBoxplot(datosBoxplot);
        setFrecuencias(datosFrecuencias);
      } catch (err) {
        if (!activo) return;

        setError(
          err instanceof Error
            ? err.message
            : "No pudimos cargar las estadísticas"
        );
      } finally {
        if (activo) {
          setCargando(false);
        }
      }
    }

    cargarEstadisticas();

    return () => {
      activo = false;
    };
  }, []);

  // =========================
  // FORMATO DE VALORES
  // =========================

  const formatearNumero = (valor: number) =>
    valor.toLocaleString("es-AR");

  const formatearMoneda = (valor: number) =>
    valor.toLocaleString("es-AR", {
      style: "currency",
      currency: "ARS",
    });

  const formatearImporte = (
    valor: number | null | undefined
  ) =>
    valor == null
      ? "Sin datos"
      : formatearMoneda(valor);

  const formatearPorcentaje = (
    valor: number | null | undefined
  ) =>
    valor == null
      ? "Sin datos"
      : `${valor.toLocaleString("es-AR", {
          maximumFractionDigits: 2,
        })}%`;

  // =========================
  // INDICADORES GENERALES
  // =========================

  const indicadoresGenerales = resumen
    ? [
        {
          titulo: "Usuarios registrados",
          valor: formatearNumero(resumen.usuarios_total),
        },
        {
          titulo: "Comercios",
          valor: formatearNumero(resumen.comercios_total),
        },
        {
          titulo: "Consorcios",
          valor: formatearNumero(resumen.consorcios_total),
        },
        {
          titulo: "Pedidos",
          valor: formatearNumero(resumen.pedidos_total),
        },
        {
          titulo: "Comercios activos",
          valor: formatearNumero(resumen.comercios_activos),
        },
        {
          titulo: "Consorcios activos",
          valor: formatearNumero(resumen.consorcios_activos),
        },
        {
          titulo: "Promedio por pedido",
          valor: formatearImporte(resumen.promedio_pedido),
        },
      ]
    : [];

  // =========================
  // INDICADORES ECONÓMICOS
  // =========================

  const indicadoresEconomicos = estadisticasImportes
    ? [
        {
          titulo: "Media",
          valor: formatearImporte(
            estadisticasImportes.media
          ),
        },
        {
          titulo: "Mediana",
          valor: formatearImporte(
            estadisticasImportes.mediana
          ),
        },
        {
          titulo: "Pedido mínimo",
          valor: formatearImporte(
            estadisticasImportes.minimo
          ),
        },
        {
          titulo: "Pedido máximo",
          valor: formatearImporte(
            estadisticasImportes.maximo
          ),
        },
        {
          titulo: "Desviación estándar",
          valor: formatearImporte(
            estadisticasImportes.desviacion_estandar
          ),
        },
        {
          titulo: "Primer cuartil (Q1)",
          valor: formatearImporte(
            estadisticasImportes.q1
          ),
        },
        {
          titulo: "Tercer cuartil (Q3)",
          valor: formatearImporte(
            estadisticasImportes.q3
          ),
        },
        {
          titulo: "Rango",
          valor: formatearImporte(
            estadisticasImportes.rango
          ),
        },
        {
          titulo: "Rango intercuartílico",
          valor: formatearImporte(
            estadisticasImportes.rango_intercuartilico
          ),
        },
        {
          titulo: "Coeficiente de variación",
          valor: formatearPorcentaje(
            estadisticasImportes.coeficiente_variacion
          ),
        },
      ]
    : [];

  // =========================
  // EVOLUCIÓN TEMPORAL
  // =========================

  const maximoPedidosDia = Math.max(
    0,
    ...(pedidosPorDia?.evolucion.map(
      (item) => item.cantidad
    ) ?? [])
  );

  // =========================
  // INTERFAZ
  // =========================

  return (
    <PageContainer className="admin-page-container">
      <section className="admin-dashboard">

        {/* NAVEGACIÓN */}

        <Link className="back-link" to="/app">
          ← Volver al inicio
        </Link>

        <PageHeader
          title="MiniLoop Control Center"
          description="Administración y monitoreo global de la plataforma."
        />

        {/* CARGA Y ERRORES */}

        {cargando && (
          <p>Cargando estadísticas...</p>
        )}

        {error && (
          <p role="alert">
            No pudimos cargar los indicadores: {error}
          </p>
        )}

        {!cargando && !error && resumen && (
          <>
            {/* =========================
                INDICADORES GENERALES
            ========================= */}

            <div className="dashboard-grid">
              {indicadoresGenerales.map((indicador) => (
                <Card
                  key={indicador.titulo}
                  className="admin-stat-card"
                >
                  <h3 className="admin-stat-card__label">
                    {indicador.titulo}
                  </h3>

                  <p className="admin-stat-card__value">
                    {indicador.valor}
                  </p>
                </Card>
              ))}
            </div>

            {/* =========================
                ESTADÍSTICAS DE PEDIDOS
            ========================= */}

            <section className="admin-analytics-section">
              <div className="admin-analytics-section__header">
                <h2>Estadísticas de pedidos</h2>
                <p>
                  Distribución de frecuencias por estado.
                </p>
              </div>

              <Card className="admin-chart-card">
                <h3>Pedidos por estado</h3>

                {!pedidosPorEstado ||
                pedidosPorEstado.total === 0 ? (
                  <p>No hay pedidos registrados.</p>
                ) : (
                  <div className="admin-chart">
                    {pedidosPorEstado.distribucion.map(
                      (item) => (
                        <div
                          className="admin-chart__item"
                          key={item.estado}
                        >
                          <div className="admin-chart__info">
                            <span>{item.estado}</span>

                            <span>
                              {item.cantidad} pedidos
                              {" · "}
                              {item.porcentaje.toLocaleString(
                                "es-AR"
                              )}
                              %
                            </span>
                          </div>

                          <div className="admin-chart__track">
                            <div
                              className="admin-chart__bar"
                              style={{
                                width: `${Math.min(
                                  100,
                                  Math.max(
                                    0,
                                    item.porcentaje
                                  )
                                )}%`,
                              }}
                            />
                          </div>
                        </div>
                      )
                    )}
                  </div>
                )}

                <p className="admin-chart__footer">
                  Total de pedidos:{" "}
                  {formatearNumero(
                    pedidosPorEstado?.total ?? 0
                  )}
                </p>
              </Card>
            </section>

            {/* =========================
                ANÁLISIS ECONÓMICO
            ========================= */}

            <section className="admin-analytics-section">
              <div className="admin-analytics-section__header">
                <h2>Análisis económico</h2>
                <p>
                  Medidas estadísticas de los importes
                  de pedidos registrados.
                </p>
              </div>

              {estadisticasImportes && (
                <>
                  <div className="dashboard-grid">
                    {indicadoresEconomicos.map(
                      (indicador) => (
                        <Card
                          key={indicador.titulo}
                          className="admin-stat-card"
                        >
                          <h3 className="admin-stat-card__label">
                            {indicador.titulo}
                          </h3>

                          <p className="admin-stat-card__value">
                            {indicador.valor}
                          </p>
                        </Card>
                      )
                    )}
                  </div>

                  <p className="admin-chart__footer">
                    Cantidad de pedidos analizados:{" "}
                    {formatearNumero(
                      estadisticasImportes.cantidad
                    )}
                  </p>
                </>
              )}
            </section>

            {/* =========================
                BOXPLOT - HITO 8
            ========================= */}

            <section className="admin-analytics-section">
              <div className="admin-analytics-section__header">
                <h2>Distribución de importes</h2>
                <p>
                  Diagrama de caja y detección de valores
                  atípicos mediante el criterio de Tukey.
                </p>
              </div>

              <Card className="admin-chart-card">
                <h3>Boxplot de pedidos</h3>

                {boxplot ? (
                  <PedidosBoxplotChart datos={boxplot} />
                ) : (
                  <p>No hay datos disponibles.</p>
                )}
              </Card>
            </section>

            {/* =========================
                FRECUENCIAS - HITO 9
            ========================= */}

            <section className="admin-analytics-section">
              <div className="admin-analytics-section__header">
                <h2>Distribución de frecuencias</h2>
                <p>
                  Tabla estadística e histograma de importes
                  utilizando la regla de Sturges.
                </p>
              </div>

              <Card className="admin-chart-card">
                <h3>Frecuencias por intervalo</h3>

                {frecuencias ? (
                  <PedidosFrecuenciasChart
                    datos={frecuencias}
                  />
                ) : (
                  <p>No hay datos disponibles.</p>
                )}
              </Card>
            </section>

            {/* =========================
                EVOLUCIÓN TEMPORAL
            ========================= */}

            <section className="admin-analytics-section">
              <div className="admin-analytics-section__header">
                <h2>Evolución de pedidos</h2>
                <p>
                  Cantidad de pedidos registrados por día.
                </p>
              </div>

              <Card className="admin-chart-card">
                <h3>Pedidos por fecha</h3>

                {!pedidosPorDia ||
                pedidosPorDia.evolucion.length === 0 ? (
                  <p>No hay pedidos registrados.</p>
                ) : (
                  <div className="admin-timeline">
                    {pedidosPorDia.evolucion.map(
                      (item) => {
                        const altura =
                          maximoPedidosDia > 0
                            ? (item.cantidad /
                                maximoPedidosDia) * 100
                            : 0;

                        return (
                          <div
                            className="admin-timeline__item"
                            key={item.fecha}
                          >
                            <span className="admin-timeline__value">
                              {item.cantidad}
                            </span>

                            <div className="admin-timeline__track">
                              <div
                                className="admin-timeline__bar"
                                style={{
                                  height: `${altura}%`,
                                }}
                              />
                            </div>

                            <span className="admin-timeline__date">
                              {item.fecha
                                .split("-")
                                .reverse()
                                .join("/")}
                            </span>
                          </div>
                        );
                      }
                    )}
                  </div>
                )}

                <p className="admin-chart__footer">
                  Total de pedidos:{" "}
                  {formatearNumero(
                    pedidosPorDia?.total ?? 0
                  )}
                </p>
              </Card>
            </section>
          </>
        )}
      </section>
    </PageContainer>
  );
}
