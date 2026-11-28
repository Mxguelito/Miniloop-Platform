import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import PageContainer from "../../components/ui/PageContainer";

import Card from "../../components/ui/Card";
import PedidosBoxplotChart from "./PedidosBoxplotChart";
import PedidosFrecuenciasChart from "./PedidosFrecuenciasChart";
import ProductosParetoChart from "./ProductosParetoChart";
import PedidosEvolucionChart from "./PedidosEvolucionChart";
import {
  obtenerAnalyticsResumen,
  obtenerPedidosPorEstado,
  obtenerEstadisticasImportes,
  obtenerPedidosPorDia,
  obtenerPedidosBoxplot,
  obtenerPedidosFrecuencias,
  obtenerProductosVentas,
  type AnalyticsResumen,
  type PedidosPorEstadoResponse,
  type EstadisticasImportes,
  type PedidosPorDiaResponse,
  type PedidosBoxplot,
  type PedidosFrecuencias,
  type ProductosVentas,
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
  const [productosVentas, setProductosVentas] = useState<ProductosVentas | null>(null);
  const [errorPareto, setErrorPareto] = useState<string | null>(null);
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
          resultadoPareto,
        ] = await Promise.all([
          obtenerAnalyticsResumen(),
          obtenerPedidosPorEstado(),
          obtenerEstadisticasImportes(),
          obtenerPedidosPorDia(),
          obtenerPedidosBoxplot(),
          obtenerPedidosFrecuencias(),
          obtenerProductosVentas().then(datos => ({ datos, error: null })).catch((err: unknown) => ({ datos: null, error: err instanceof Error ? err.message : "No pudimos cargar Pareto" })),
        ]);
        if (!activo) return;
        setResumen(datosResumen);
        setPedidosPorEstado(datosPedidos);
        setEstadisticasImportes(datosImportes);
        setPedidosPorDia(datosPorDia);
        setBoxplot(datosBoxplot);
        setFrecuencias(datosFrecuencias);
        setProductosVentas(resultadoPareto.datos);
        setErrorPareto(resultadoPareto.error);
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
  const formatearFecha = (fecha: string) =>
    fecha.split("-").reverse().join("/");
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
  // DISTRIBUCIÓN POR ESTADO
  // =========================
  const distribucion =
    pedidosPorEstado?.distribucion ?? [];
  const maximoEstado = Math.max(
    0,
    ...distribucion.map((item) => item.cantidad)
  );
  const estadosMasFrecuentes = distribucion.filter(
    (item) => item.cantidad === maximoEstado
  );
  // =========================
  // EVOLUCIÓN TEMPORAL
  // =========================
  const evolucion = [
    ...(pedidosPorDia?.evolucion ?? []),
  ].sort((a, b) => a.fecha.localeCompare(b.fecha));
  const maximoPedidosDia = Math.max(
    0,
    ...evolucion.map((item) => item.cantidad)
  );
  const diasMayorActividad = evolucion.filter(
    (item) => item.cantidad === maximoPedidosDia
  );
  const escalaTemporal = Math.max(1, maximoPedidosDia);
  const pasoTemporal = Math.max(
    1,
    Math.ceil(escalaTemporal / 5)
  );
  const limiteTemporal =
    Math.ceil(escalaTemporal / pasoTemporal) *
    pasoTemporal;
  const marcasTemporales = Array.from(
    { length: limiteTemporal / pasoTemporal + 1 },
    (_, index) => index * pasoTemporal
  );
  // =========================
  // DIMENSIONES DEL GRÁFICO
  // =========================
  const anchoGrafico = Math.max(
    800,
    evolucion.length * 110 + 120
  );
  const izquierda = 80;
  const derecha = anchoGrafico - 50;
  const arriba = 35;
  const abajo = 240;
  const ancho = derecha - izquierda;
  const alto = abajo - arriba;
  const espacio =
    ancho / Math.max(1, evolucion.length);
  const anchoBarra = Math.min(90, espacio * 0.55);
  const posicionY = (valor: number) =>
    abajo - (valor / limiteTemporal) * alto;
  // =========================
  // ESTILOS REUTILIZABLES
  // =========================
  const estiloInterpretacion = {
    background: "#f8fafc",
    borderLeft: "4px solid #5b4cf0",
    borderRadius: "8px",
    padding: "22px",
    marginTop: "24px",
    lineHeight: 1.7,
    color: "#334155",
  };
  const estiloDescripcion = {
    color: "#64748b",
    lineHeight: 1.7,
    margin: "12px 0 24px",
  };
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
        <header className="analytics-hero">
  <div className="analytics-hero__top">
    <span className="analytics-hero__eyebrow">
      MINILOOP / ADMINISTRACIÓN
    </span>

    <span className="analytics-hero__role">
      Superadmin
    </span>
  </div>

  <h1>MiniLoop Control Center</h1>

  <p>
    Monitoreo de operaciones, análisis estadístico
    e inteligencia comercial de la plataforma.
  </p>

  {!cargando && !error && resumen && (
    <div className="analytics-hero__status">
      <span />
      Datos obtenidos de la plataforma
    </div>
  )}
</header>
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
            <Card className="analytics-navigation">
  <div className="analytics-navigation__header">
    <span className="analytics-eyebrow">
      CENTRO DE ANÁLISIS
    </span>

    <h2>Inteligencia comercial</h2>

    <p>
      Transformamos los datos de MiniLoop en
      información útil para la toma de decisiones.
    </p>
  </div>

  <nav
    className="analytics-navigation__grid"
    aria-label="Secciones estadísticas"
  >
    {[
      {
        id: "estados",
        numero: "01",
        titulo: "Estados",
        descripcion: "Situación de los pedidos",
      },
      {
        id: "importes",
        numero: "02",
        titulo: "Importes",
        descripcion: "Análisis económico",
      },
      {
        id: "boxplot",
        numero: "03",
        titulo: "Boxplot",
        descripcion: "Dispersión y valores atípicos",
      },
      {
        id: "frecuencias",
        numero: "04",
        titulo: "Histograma",
        descripcion: "Distribución de frecuencias",
      },
      {
        id: "evolucion",
        numero: "05",
        titulo: "Actividad diaria",
        descripcion: "Pedidos por fecha",
      },
      {
        id: "pareto",
        numero: "06",
        titulo: "Pareto",
        descripcion: "Priorización de productos",
      },
      {
        id: "metodologia",
        numero: "07",
        titulo: "Metodología",
        descripcion: "Datos y limitaciones",
      },
    ].map((item) => (
      <a
        key={item.id}
        href={`#${item.id}`}
        className="analytics-navigation__item"
      >
        <span className="analytics-navigation__number">
          {item.numero}
        </span>

        <div>
          <strong>{item.titulo}</strong>
          <small>{item.descripcion}</small>
        </div>

        <span className="analytics-navigation__arrow">
          →
        </span>
      </a>
    ))}
  </nav>
</Card>
           {/* =========================
    INDICADORES GENERALES
========================= */}

<section className="analytics-overview">
  <div className="analytics-overview__header">
    <span>VISIÓN GENERAL</span>

    <h2>Resumen de la plataforma</h2>

    <p>
      Indicadores generales de las operaciones
      registradas en MiniLoop.
    </p>
  </div>

  <div className="analytics-kpi-grid">
    {indicadoresGenerales.map((indicador, index) => (
      <Card
        key={indicador.titulo}
        className={`analytics-kpi ${
          index === 6
            ? "analytics-kpi--featured"
            : index === 4 || index === 5
              ? "analytics-kpi--active"
              : ""
        }`}
      >
        <div className="analytics-kpi__top">
          <span className="analytics-kpi__number">
            {String(index + 1).padStart(2, "0")}
          </span>

          <span className="analytics-kpi__category">
            {index === 6
              ? "ECONÓMICO"
              : index === 4 || index === 5
                ? "OPERATIVO"
                : "GENERAL"}
          </span>
        </div>

        <h3>{indicador.titulo}</h3>

        <strong className="analytics-kpi__value">
          {indicador.valor}
        </strong>

        <p className="analytics-kpi__description">
          {[
            "Total de cuentas registradas.",
            "Comercios incorporados al sistema.",
            "Consorcios registrados en la plataforma.",
            "Total de pedidos en todos sus estados.",
            "Comercios actualmente activos.",
            "Consorcios actualmente activos.",
            "Media aritmética del importe de los pedidos.",
          ][index]}
        </p>
      </Card>
    ))}
  </div>
</section>
            {/* =========================
                ESTADÍSTICAS DE PEDIDOS
            ========================= */}
            {/* =========================
    ESTADÍSTICAS DE PEDIDOS
========================= */}

<section
  className="admin-analytics-section"
  id="estados"
>
  <div className="analytics-overview__header">
    <span>01 / ANÁLISIS OPERATIVO</span>

    <h2>Distribución de pedidos por estado</h2>

    <p>
      Analizamos la situación actual de las operaciones
      registradas en MiniLoop.
    </p>
  </div>

  <Card className="analytics-study">
    <div className="analytics-study__header">
      <span className="analytics-study__eyebrow">
        ESTADÍSTICA DESCRIPTIVA
      </span>

      <h3>Estado de las operaciones</h3>

      <p>
        Variable cualitativa nominal. Clasificamos los
        pedidos según su estado y analizamos sus
        frecuencias absolutas y relativas.
      </p>
    </div>

    {!pedidosPorEstado ||
    pedidosPorEstado.total === 0 ? (
      <p>No hay pedidos registrados para analizar.</p>
    ) : (
      <>
        {/* INDICADORES PRINCIPALES */}

        <div className="analytics-metrics">
          <div className="analytics-metric">
            <span>Pedidos analizados</span>

            <strong>
              {formatearNumero(pedidosPorEstado.total)}
            </strong>

            <small>Universo de pedidos registrados</small>
          </div>

          <div className="analytics-metric analytics-metric--success">
            <span>Pedidos entregados</span>

            <strong>
              {formatearPorcentaje(
                distribucion.find(
                  (item) => item.estado === "ENTREGADO"
                )?.porcentaje ?? 0
              )}
            </strong>

            <small>Proporción de pedidos entregados</small>
          </div>

          <div className="analytics-metric analytics-metric--danger">
            <span>Pedidos cancelados</span>

            <strong>
              {formatearPorcentaje(
                distribucion.find(
                  (item) => item.estado === "CANCELADO"
                )?.porcentaje ?? 0
              )}
            </strong>

            <small>Proporción de cancelaciones</small>
          </div>
        </div>

        {/* GRÁFICO DE BARRAS */}

        <div className="analytics-status-chart">
          <div className="analytics-block-heading">
            <h4>Distribución porcentual</h4>

            <p>
              Comparación de las frecuencias relativas
              de cada estado.
            </p>
          </div>

          {[...distribucion]
            .sort((a, b) => b.cantidad - a.cantidad)
            .map((item) => (
              <div
                className="analytics-status-row"
                key={item.estado}
              >
                <div className="analytics-status-row__info">
                  <strong>{item.estado}</strong>

                  <span>
                    {formatearNumero(item.cantidad)}
                    {" "}
                    {item.cantidad === 1
                      ? "pedido"
                      : "pedidos"}
                    {" · "}
                    <b>
                      {formatearPorcentaje(
                        item.porcentaje
                      )}
                    </b>
                  </span>
                </div>

                <div className="analytics-status-track">
                  <div
                    className="analytics-status-bar"
                    style={{
                      width: `${Math.min(
                        100,
                        Math.max(0, item.porcentaje)
                      )}%`,

                      background:
                        item.estado === "ENTREGADO"
                          ? "#16a34a"
                          : item.estado === "CANCELADO"
                            ? "#dc2626"
                            : item.estado === "PENDIENTE"
                              ? "#d97706"
                              : "#6355e8",
                    }}
                  />
                </div>
              </div>
            ))}

          <div className="analytics-status-axis">
            {[0, 25, 50, 75, 100].map((valor) => (
              <span key={valor}>{valor}%</span>
            ))}
          </div>

          <p className="analytics-axis-label">
            Frecuencia relativa porcentual (%)
          </p>
        </div>

        {/* TABLA DE FRECUENCIAS */}

        <div className="analytics-block-heading">
          <h4>Tabla de frecuencias</h4>

          <p>
            Organización de los datos por categoría.
          </p>
        </div>

        <div className="analytics-table-wrapper">
          <table className="analytics-table">
            <thead>
              <tr>
                <th>Estado del pedido</th>
                <th>Frecuencia absoluta (fi)</th>
                <th>Frecuencia relativa (hi)</th>
                <th>Porcentaje (hi %)</th>
              </tr>
            </thead>

            <tbody>
              {[...distribucion]
                .sort((a, b) => b.cantidad - a.cantidad)
                .map((item) => (
                  <tr key={item.estado}>
                    <td>{item.estado}</td>

                    <td>
                      {formatearNumero(item.cantidad)}
                    </td>

                    <td>
                      {(
                        item.cantidad /
                        pedidosPorEstado.total
                      ).toLocaleString("es-AR", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 4,
                      })}
                    </td>

                    <td>
                      {formatearPorcentaje(
                        item.porcentaje
                      )}
                    </td>
                  </tr>
                ))}
            </tbody>

            <tfoot>
              <tr>
                <td>Total</td>
                <td>
                  {formatearNumero(pedidosPorEstado.total)}
                </td>
                <td>1,00</td>
                <td>100%</td>
              </tr>
            </tfoot>
          </table>
        </div>

        {/* CONCEPTOS E INTERPRETACIÓN */}

        <div className="analytics-insights">
          <div className="analytics-insight">
            <span>01 / FUNDAMENTO TEÓRICO</span>

            <h4>¿Qué estamos aplicando?</h4>

            <p>
              Estadística descriptiva mediante una
              distribución de frecuencias de una
              variable cualitativa nominal.
            </p>

            <p>
              Aplicamos frecuencia absoluta (fi),
              frecuencia relativa (hi), moda y
              representación mediante barras.
            </p>
          </div>

          <div className="analytics-insight">
            <span>02 / RESULTADO</span>

            <h4>¿Qué nos dicen los datos?</h4>

            <p>
              {estadosMasFrecuentes.length === 1
                ? "La moda de la distribución es "
                : "Las categorías modales son "}

              <strong>
                {estadosMasFrecuentes
                  .map((item) => item.estado)
                  .join(", ")}
              </strong>
              .
            </p>

            <p>
              Cada categoría modal registra{" "}
              <strong>{maximoEstado}</strong>
              {" "}
              {maximoEstado === 1 ? "pedido" : "pedidos"},
              equivalente al{" "}
              <strong>
                {formatearPorcentaje(
                  (maximoEstado /
                    pedidosPorEstado.total) *
                    100
                )}
              </strong>{" "}
              del total.
            </p>
          </div>

          <div className="analytics-insight">
            <span>03 / PROBLEMÁTICA</span>

            <h4>¿Qué problema abordamos?</h4>

            <p>
              La falta de información organizada sobre
              el estado de los pedidos dificulta
              detectar operaciones sin finalizar,
              cancelaciones y problemas de gestión.
            </p>
          </div>

          <div className="analytics-insight">
            <span>04 / APLICACIÓN COMERCIAL</span>

            <h4>¿Qué decisiones podemos tomar?</h4>

            <p>
              Supervisar pedidos pendientes y listos,
              investigar las causas de cancelación
              y mejorar la organización de las
              operaciones comerciales.
            </p>

            <p>
              Los resultados permiten establecer
              indicadores de seguimiento para evaluar
              futuras mejoras.
            </p>
          </div>
        </div>

        {/* LIMITACIONES */}

        <div className="analytics-study__footer">
          <strong>Fuente:</strong> base de datos
          PostgreSQL de MiniLoop.

          <br />

          <strong>Universo analizado:</strong>{" "}
          {formatearNumero(pedidosPorEstado.total)}
          {" "}pedidos registrados.

          <br />

          <strong>Alcance:</strong> análisis descriptivo
          del estado actual de los pedidos. No permite
          determinar por sí solo las causas de
          cancelación ni predecir resultados futuros.
        </div>
      </>
    )}
  </Card>
</section>
            {/* =========================
    ANÁLISIS ECONÓMICO
========================= */}

<section
  className="admin-analytics-section"
  id="importes"
>
  <div className="analytics-overview__header">
    <span>02 / ANÁLISIS ECONÓMICO</span>

    <h2>Comportamiento de los importes</h2>

    <p>
      Analizamos los valores centrales, la posición
      y la variabilidad económica de los pedidos.
    </p>
  </div>

  {!estadisticasImportes ||
  estadisticasImportes.cantidad === 0 ? (
    <Card className="analytics-study">
      <p>No hay importes disponibles para analizar.</p>
    </Card>
  ) : (
    <div className="analytics-economic">

      {/* TENDENCIA CENTRAL */}

      <Card className="analytics-study">
        <div className="analytics-study__header">
          <span className="analytics-study__eyebrow">
            01 / TENDENCIA CENTRAL
          </span>

          <h3>¿Cuánto representa un pedido habitual?</h3>

          <p>
            Aplicamos medidas de tendencia central
            para identificar valores representativos
            de los importes registrados.
          </p>
        </div>

        <div className="analytics-metrics">
          {indicadoresEconomicos
            .slice(0, 2)
            .map((indicador, index) => (
              <div
                className="analytics-metric"
                key={indicador.titulo}
              >
                <span>{indicador.titulo}</span>

                <strong>{indicador.valor}</strong>

                <small>
                  {index === 0
                    ? "Suma de los importes dividida por la cantidad de pedidos."
                    : "Valor central de los importes ordenados."}
                </small>
              </div>
            ))}
        </div>

        {/* COMPARACIÓN VISUAL */}

        <div className="analytics-status-chart">
          <div className="analytics-block-heading">
            <h4>Comparación entre media y mediana</h4>

            <p>
              Ambas medidas se representan sobre
              una misma escala monetaria.
            </p>
          </div>

          {[
            {
              titulo: "Media",
              valor: estadisticasImportes.media ?? 0,
              color: "#6355e8",
            },
            {
              titulo: "Mediana",
              valor: estadisticasImportes.mediana ?? 0,
              color: "#0d9488",
            },
          ].map((item) => {
            const maximo = Math.max(
              1,
              estadisticasImportes.media ?? 0,
              estadisticasImportes.mediana ?? 0
            );

            return (
              <div
                className="analytics-status-row"
                key={item.titulo}
              >
                <div className="analytics-status-row__info">
                  <strong>{item.titulo}</strong>

                  <b>
                    {formatearImporte(item.valor)}
                  </b>
                </div>

                <div className="analytics-status-track">
                  <div
                    className="analytics-status-bar"
                    style={{
                      width: `${
                        Math.max(0, item.valor) /
                        maximo * 100
                      }%`,
                      background: item.color,
                    }}
                  />
                </div>
              </div>
            );
          })}

          <div className="analytics-status-axis">
            {[0, 0.25, 0.5, 0.75, 1].map(
              (proporcion) => (
                <span key={proporcion}>
                  {formatearImporte(
                    Math.max(
                      1,
                      estadisticasImportes.media ?? 0,
                      estadisticasImportes.mediana ?? 0
                    ) * proporcion
                  )}
                </span>
              )
            )}
          </div>

          <p className="analytics-axis-label">
            Importe monetario (ARS)
          </p>
        </div>

        <div className="analytics-insight">
          <span>INTERPRETACIÓN ESTADÍSTICA</span>

          <h4>¿Qué diferencia existe?</h4>

          <p>
            {(estadisticasImportes.media ?? 0) >
            (estadisticasImportes.mediana ?? 0)
              ? "La media supera a la mediana. Esto sugiere que los pedidos de importes elevados influyen sobre el promedio."
              : (estadisticasImportes.media ?? 0) <
                (estadisticasImportes.mediana ?? 0)
                ? "La media es inferior a la mediana. Los importes bajos pueden estar influyendo sobre el promedio."
                : "La media y la mediana coinciden. Sin embargo, esto no garantiza que la distribución sea simétrica."}
          </p>

          <p>
            La mediana es menos sensible a los valores
            extremos y complementa la información
            proporcionada por la media.
          </p>
        </div>
      </Card>

      {/* MEDIDAS DE POSICIÓN */}

      <Card className="analytics-study">
        <div className="analytics-study__header">
          <span className="analytics-study__eyebrow">
            02 / POSICIÓN ESTADÍSTICA
          </span>

          <h3>Posición y valores extremos</h3>

          <p>
            Identificamos los límites de los importes
            y su ubicación dentro de la distribución.
          </p>
        </div>

        <div className="analytics-economic__grid">
          {[
            {
              titulo: "Pedido mínimo",
              valor: estadisticasImportes.minimo,
              descripcion: "Menor importe registrado.",
            },
            {
              titulo: "Pedido máximo",
              valor: estadisticasImportes.maximo,
              descripcion: "Mayor importe registrado.",
            },
            {
              titulo: "Primer cuartil (Q1)",
              valor: estadisticasImportes.q1,
              descripcion: "Percentil 25 de la distribución.",
            },
            {
              titulo: "Tercer cuartil (Q3)",
              valor: estadisticasImportes.q3,
              descripcion: "Percentil 75 de la distribución.",
            },
          ].map((item) => (
            <div
              className="analytics-metric"
              key={item.titulo}
            >
              <span>{item.titulo}</span>

              <strong>
                {formatearImporte(item.valor)}
              </strong>

              <small>{item.descripcion}</small>
            </div>
          ))}
        </div>

        <div className="analytics-economic__interval">
          <span>INTERVALO CENTRAL DE LA DISTRIBUCIÓN</span>

          <div className="analytics-economic__interval-values">
            <div>
              <small>Primer cuartil (Q1)</small>

              <strong>
                {formatearImporte(
                  estadisticasImportes.q1
                )}
              </strong>
            </div>

            <div className="analytics-economic__interval-arrow">
              →
            </div>

            <div>
              <small>Tercer cuartil (Q3)</small>

              <strong>
                {formatearImporte(
                  estadisticasImportes.q3
                )}
              </strong>
            </div>
          </div>

          <p>
            Los cuartiles delimitan aproximadamente
            el 50% central de la distribución.
          </p>
        </div>

        <div className="analytics-insight">
          <span>INTERPRETACIÓN ESTADÍSTICA</span>

          <h4>¿Qué nos aportan los cuartiles?</h4>

          <p>
            Permiten identificar la zona central de
            los importes sin depender exclusivamente
            de los valores mínimos y máximos.
          </p>

          <p>
            Esta información será utilizada posteriormente
            en el diagrama de caja para analizar la
            dispersión y detectar valores atípicos.
          </p>
        </div>
      </Card>

      {/* MEDIDAS DE DISPERSIÓN */}

      <Card className="analytics-study">
        <div className="analytics-study__header">
          <span className="analytics-study__eyebrow">
            03 / VARIABILIDAD ESTADÍSTICA
          </span>

          <h3>¿Cuánto varían los importes?</h3>

          <p>
            Aplicamos medidas de dispersión para
            conocer las diferencias existentes entre
            los importes de los pedidos.
          </p>
        </div>

        <div className="analytics-economic__grid">
          {[
            {
              titulo: "Rango",
              valor: formatearImporte(
                estadisticasImportes.rango
              ),
              descripcion:
                "Diferencia entre el máximo y el mínimo.",
              formula: "R = Máximo − Mínimo",
            },
            {
              titulo: "Rango intercuartílico",
              valor: formatearImporte(
                estadisticasImportes.rango_intercuartilico
              ),
              descripcion:
                "Amplitud del intervalo central.",
              formula: "RIC = Q3 − Q1",
            },
            {
              titulo: "Desviación estándar",
              valor: formatearImporte(
                estadisticasImportes.desviacion_estandar
              ),
              descripcion:
                "Dispersión poblacional respecto de la media.",
              formula: "σ = √[Σ(xᵢ − μ)² / N]",
            },
            {
              titulo: "Coeficiente de variación",
              valor: formatearPorcentaje(
                estadisticasImportes.coeficiente_variacion
              ),
              descripcion:
                "Dispersión relativa respecto de la media.",
              formula: "CV = (σ / μ) × 100",
            },
          ].map((item) => (
            <div
              className="analytics-metric"
              key={item.titulo}
            >
              <span>{item.titulo}</span>

              <strong>{item.valor}</strong>

              <small>{item.descripcion}</small>

              <div className="analytics-formula">
                {item.formula}
              </div>
            </div>
          ))}
        </div>

        <div className="analytics-insight">
          <span>INTERPRETACIÓN ESTADÍSTICA</span>

          <h4>Variabilidad de los pedidos</h4>

          <p>
            El coeficiente de variación registrado es de{" "}
            <strong>
              {formatearPorcentaje(
                estadisticasImportes.coeficiente_variacion
              )}
            </strong>
            .
          </p>

          <p>
            {(estadisticasImportes.media ?? 0) <= 0
              ? "El coeficiente de variación requiere una media positiva para esta interpretación."
              : (estadisticasImportes.coeficiente_variacion ?? 0) > 100
                ? "La desviación estándar supera a la media. Existe una elevada dispersión relativa, por lo que el promedio debe interpretarse junto con otras medidas estadísticas."
                : "El coeficiente expresa la magnitud de la desviación estándar respecto de la media. Su interpretación depende del contexto de los pedidos analizados."}
          </p>
        </div>
      </Card>

      {/* APLICACIÓN COMERCIAL */}

      <Card className="analytics-study">
        <div className="analytics-study__header">
          <span className="analytics-study__eyebrow">
            04 / INTELIGENCIA COMERCIAL
          </span>

          <h3>De los datos a las decisiones</h3>

          <p>
            Transformamos los resultados estadísticos
            en información útil para la gestión comercial.
          </p>
        </div>

        <div className="analytics-insights">
          <div className="analytics-insight">
            <span>FUNDAMENTO TEÓRICO</span>

            <h4>¿Qué estamos aplicando?</h4>

            <p>
              Estadística descriptiva sobre una variable
              cuantitativa monetaria: el importe total
              de cada pedido.
            </p>

            <p>
              Utilizamos medidas de tendencia central,
              posición y dispersión.
            </p>
          </div>

          <div className="analytics-insight">
            <span>PROBLEMÁTICA</span>

            <h4>¿Qué problema abordamos?</h4>

            <p>
              Desconocer los importes habituales de
              los pedidos y su variabilidad dificulta
              establecer referencias comerciales y
              diseñar promociones fundamentadas.
            </p>
          </div>

          <div className="analytics-insight">
            <span>RESULTADO ESTADÍSTICO</span>

            <h4>¿Qué descubrimos?</h4>

            <p>
              El importe promedio es de{" "}
              <strong>
                {formatearImporte(
                  estadisticasImportes.media
                )}
              </strong>
              , mientras que la mediana es de{" "}
              <strong>
                {formatearImporte(
                  estadisticasImportes.mediana
                )}
              </strong>
              .
            </p>

            <p>
              Comparar ambas medidas y su dispersión
              permite comprender mejor el comportamiento
              de los importes registrados.
            </p>
          </div>

          <div className="analytics-insight">
            <span>APLICACIÓN COMERCIAL</span>

            <h4>¿Qué decisiones podemos tomar?</h4>

            <p>
              Evaluar promociones por importe,
              identificar segmentos de pedidos,
              estudiar posibles valores mínimos de
              compra y analizar operaciones de
              importes elevados.
            </p>

            <p>
              Las decisiones podrán evaluarse mediante
              nuevas mediciones estadísticas.
            </p>
          </div>
        </div>

        <div className="analytics-study__footer">
          <strong>Fuente:</strong> base de datos
          PostgreSQL de MiniLoop.

          <br />

          <strong>Universo analizado:</strong>{" "}
          {formatearNumero(
            estadisticasImportes.cantidad
          )}{" "}
          pedidos registrados.

          <br />

          <strong>Unidad monetaria:</strong> pesos
          argentinos (ARS).

          <br />

          <strong>Alcance:</strong> incluye pedidos
          en sus diferentes estados. Los importes
          registrados no representan necesariamente
          ingresos efectivamente cobrados ni ganancias.
        </div>
      </Card>
    </div>
  )}
</section>
            {/* =========================
    BOXPLOT
========================= */}

<section
  className="admin-analytics-section"
  id="boxplot"
>
  <div className="analytics-overview__header">
    <span>03 / ANÁLISIS DE DISTRIBUCIÓN</span>

    <h2>Detección de operaciones atípicas</h2>

    <p>
      Identificamos importes habituales y operaciones
      que se alejan del comportamiento general.
    </p>
  </div>

  <Card className="analytics-study">
    <div className="analytics-study__header">
      <span className="analytics-study__eyebrow">
        ESTADÍSTICA DESCRIPTIVA
      </span>

      <h3>Diagrama de caja y bigotes</h3>

      <p>
        Analizamos la posición y dispersión de los
        importes mediante cuartiles y el criterio
        de Tukey.
      </p>
    </div>

    {boxplot ? (
      <PedidosBoxplotChart datos={boxplot} />
    ) : (
      <p>No hay datos disponibles.</p>
    )}
  </Card>
</section>
            {/* =========================
    DISTRIBUCIÓN DE FRECUENCIAS
========================= */}

<section
  className="admin-analytics-section"
  id="frecuencias"
>
  <div className="analytics-overview__header">
    <span>04 / DISTRIBUCIÓN DE FRECUENCIAS</span>

    <h2>Comportamiento de compra</h2>

    <p>
      Identificamos los niveles de compra más frecuentes
      para orientar decisiones comerciales.
    </p>
  </div>

  <Card className="analytics-study">
    <div className="analytics-study__header">
      <span className="analytics-study__eyebrow">
        ESTADÍSTICA DESCRIPTIVA
      </span>

      <h3>Distribución de importes agrupados</h3>

      <p>
        Analizamos la concentración de los pedidos
        mediante intervalos, tablas de frecuencias
        e histogramas.
      </p>
    </div>

    {frecuencias ? (
      <PedidosFrecuenciasChart datos={frecuencias} />
    ) : (
      <p>No hay datos disponibles.</p>
    )}
  </Card>
</section>
            {/* =========================
    EVOLUCIÓN TEMPORAL
========================= */}

<section
  className="admin-analytics-section"
  id="evolucion"
>
  <div className="analytics-overview__header">
    <span>05 / ANÁLISIS TEMPORAL</span>

    <h2>Comportamiento de la actividad comercial</h2>

    <p>
      Analizamos la cantidad de pedidos registrados
      en diferentes fechas para comprender la
      actividad de la plataforma.
    </p>
  </div>

  <Card className="analytics-study">
    <div className="analytics-study__header">
      <span className="analytics-study__eyebrow">
        ESTADÍSTICA DESCRIPTIVA
      </span>

      <h3>Distribución temporal de pedidos</h3>

      <p>
        Estudiamos las frecuencias diarias mediante
        tablas estadísticas y diagramas de barras.
      </p>
    </div>

    {pedidosPorDia ? (
      <PedidosEvolucionChart datos={pedidosPorDia} />
    ) : (
      <p>No hay datos disponibles.</p>
    )}
  </Card>
</section>

            {/* ANÁLISIS DE PRODUCTOS — PARETO */}
            <section className="admin-analytics-section" id="pareto">
              <div className="admin-analytics-section__header">
                <h2>Análisis comercial de productos</h2>
                <p>Diagrama de Pareto: unidades e importes de pedidos entregados.</p>
              </div>
              <Card className="admin-chart-card">
                <h3>Concentración de ventas por producto</h3>
                <p style={estiloDescripcion}>Productos ordenados de mayor a menor contribución, con frecuencia relativa acumulada.</p>
                {errorPareto ? (
                  <p role="alert">No pudimos cargar el análisis de productos: {errorPareto}</p>
                ) : productosVentas ? (
                  <ProductosParetoChart datos={productosVentas} />
                ) : (
                  <p>No hay datos disponibles.</p>
                )}
              </Card>
            </section>


{/* =========================
    METODOLOGÍA Y CONCLUSIONES
========================= */}

<section
  className="admin-analytics-section"
  id="metodologia"
>
  <div className="analytics-overview__header">
    <span>07 / CIERRE DEL ESTUDIO</span>

    <h2>Metodología y conclusiones</h2>

    <p>
      Fundamento metodológico, resultados, limitaciones
      y evolución del análisis estadístico de MiniLoop.
    </p>
  </div>

  <Card className="analytics-study">
    <div className="analytics-study__header">
      <span className="analytics-study__eyebrow">
        01 / DISEÑO METODOLÓGICO
      </span>

      <h3>Fundamento de la investigación</h3>

      <p>
        Aplicamos estadística descriptiva para transformar
        los datos registrados en información útil para
        la toma de decisiones comerciales.
      </p>
    </div>

    <div className="analytics-economic__grid">
      <div className="analytics-metric">
        <span>Tipo de estudio</span>
        <strong>Descriptivo</strong>
        <small>
          Organización, resumen e interpretación de datos.
        </small>
      </div>

      <div className="analytics-metric">
        <span>Pedidos registrados</span>
        <strong>
          {formatearNumero(resumen.pedidos_total)}
        </strong>
        <small>
          Población disponible al momento de la consulta.
        </small>
      </div>

      <div className="analytics-metric">
        <span>Fuente de datos</span>
        <strong>PostgreSQL</strong>
        <small>
          Base de datos de la plataforma MiniLoop.
        </small>
      </div>

      <div className="analytics-metric">
        <span>Unidad de análisis general</span>
        <strong>Pedido</strong>
        <small>
          Cada operación registrada en el sistema.
        </small>
      </div>
    </div>

    {/* PROCESAMIENTO */}

    <div className="analytics-block-heading">
      <h4>02 / Procesamiento de los datos</h4>

      <p>
        Desde el registro de las operaciones hasta
        su representación estadística.
      </p>
    </div>

    <div className="analytics-methodology-flow">
      <div className="analytics-methodology-step">
        <span>01 — EXTRACCIÓN</span>

        <h4>PostgreSQL</h4>

        <p>
          Consulta y recuperación de los registros
          almacenados en la base de datos.
        </p>
      </div>

      <span
        className="analytics-methodology-arrow"
        aria-hidden="true"
      >
        →
      </span>

      <div className="analytics-methodology-step">
        <span>02 — PROCESAMIENTO</span>

        <h4>FastAPI / Python</h4>

        <p>
          Agrupación de datos, cálculo de frecuencias
          y medidas estadísticas.
        </p>
      </div>

      <span
        className="analytics-methodology-arrow"
        aria-hidden="true"
      >
        →
      </span>

      <div className="analytics-methodology-step">
        <span>03 — VISUALIZACIÓN</span>

        <h4>React / TypeScript</h4>

        <p>
          Presentación de indicadores, tablas
          y gráficos mediante SVG.
        </p>
      </div>
    </div>

    {/* VARIABLES */}

    <div className="analytics-block-heading">
      <h4>03 / Variables analizadas</h4>

      <p>
        Clasificación de las variables utilizadas
        durante el estudio.
      </p>
    </div>

    <div className="analytics-table-wrapper">
      <table className="analytics-table">
        <thead>
          <tr>
            <th>Variable</th>
            <th>Clasificación</th>
            <th>Aplicación estadística</th>
          </tr>
        </thead>

        <tbody>
          <tr>
            <td>Estado del pedido</td>
            <td>Cualitativa nominal</td>
            <td>Frecuencias, moda y barras</td>
          </tr>

          <tr>
            <td>Importe del pedido</td>
            <td>Cuantitativa continua*</td>
            <td>
              Media, mediana, cuartiles, dispersión,
              histograma y boxplot
            </td>
          </tr>

          <tr>
            <td>Cantidad de pedidos</td>
            <td>Cuantitativa discreta</td>
            <td>Frecuencias diarias y barras</td>
          </tr>

          <tr>
            <td>Producto</td>
            <td>Cualitativa nominal</td>
            <td>Diagrama de Pareto</td>
          </tr>

          <tr>
            <td>Unidades vendidas</td>
            <td>Cuantitativa discreta</td>
            <td>Participación individual y acumulada</td>
          </tr>
        </tbody>
      </table>
    </div>

    <div className="analytics-study__footer">
      * Los importes monetarios se tratan como una
      variable continua a efectos del análisis
      mediante intervalos.
    </div>

    {/* RESULTADOS */}

    <div className="analytics-block-heading">
      <h4>04 / Principales resultados</h4>

      <p>
        Síntesis de los indicadores obtenidos
        durante el análisis estadístico.
      </p>
    </div>

    <div className="analytics-economic__grid">
      <div className="analytics-metric">
        <span>Pedidos entregados</span>

        <strong>
          {pedidosPorEstado && pedidosPorEstado.total > 0
            ? formatearPorcentaje(
                distribucion.find(
                  (item) => item.estado === "ENTREGADO"
                )?.porcentaje ?? 0
              )
            : "Sin datos"}
        </strong>

        <small>
          Proporción de operaciones entregadas.
        </small>
      </div>

      <div className="analytics-metric">
        <span>Importe promedio</span>

        <strong>
          {formatearImporte(
            estadisticasImportes?.media
          )}
        </strong>

        <small>
          Media aritmética de los importes registrados.
        </small>
      </div>

      <div className="analytics-metric">
        <span>Importe central</span>

        <strong>
          {formatearImporte(
            estadisticasImportes?.mediana
          )}
        </strong>

        <small>
          Mediana de la distribución de importes.
        </small>
      </div>

      <div className="analytics-metric">
        <span>Dispersión relativa</span>

        <strong>
          {formatearPorcentaje(
            estadisticasImportes?.coeficiente_variacion
          )}
        </strong>

        <small>
          Coeficiente de variación de los importes.
        </small>
      </div>
    </div>

    {/* CONCLUSIONES */}

    <div className="analytics-block-heading">
      <h4>05 / Conclusiones y discusión</h4>

      <p>
        Evaluación del objetivo y utilidad
        de los resultados obtenidos.
      </p>
    </div>

    <div className="analytics-insights">
      <div className="analytics-insight">
        <span>OBJETIVO</span>

        <h4>¿Qué buscamos resolver?</h4>

        <p>
          La dificultad de interpretar los datos
          comerciales cuando no se encuentran
          organizados mediante herramientas estadísticas.
        </p>
      </div>

      <div className="analytics-insight">
        <span>RESULTADO</span>

        <h4>¿Qué conseguimos?</h4>

        <p>
          Construimos un módulo capaz de resumir
          operaciones, analizar importes, detectar
          valores atípicos e identificar la
          concentración comercial de los productos.
        </p>
      </div>

      <div className="analytics-insight">
        <span>APLICACIÓN COMERCIAL</span>

        <h4>¿Para qué nos sirve?</h4>

        <p>
          Orientar promociones, supervisar operaciones,
          priorizar productos y evaluar decisiones
          comerciales mediante indicadores.
        </p>
      </div>

      <div className="analytics-insight">
        <span>EVALUACIÓN DEL OBJETIVO</span>

        <h4>Objetivo descriptivo alcanzado</h4>

        <p>
          El sistema permite transformar los registros
          disponibles en información estadística
          interpretable, sin afirmar todavía mejoras
          comerciales comprobadas.
        </p>
      </div>
    </div>

    {/* ALCANCE */}

    <div className="analytics-block-heading">
      <h4>06 / Alcance de los datos</h4>
    </div>

    <div className="analytics-economic__grid">
      <div className="analytics-metric">
        <span>Análisis general</span>

        <strong>
          {formatearNumero(resumen.pedidos_total)}
        </strong>

        <small>
          Pedidos registrados en todos sus estados.
        </small>
      </div>

      <div className="analytics-metric">
        <span>Análisis comercial de Pareto</span>

        <strong>
          {pedidosPorEstado
            ? formatearNumero(
                distribucion.find(
                  (item) => item.estado === "ENTREGADO"
                )?.cantidad ?? 0
              )
            : "Sin datos"}
        </strong>

        <small>
          Pedidos entregados según el criterio
          utilizado para el análisis comercial.
        </small>
      </div>
    </div>

    {/* LIMITACIONES Y ESTUDIOS FUTUROS */}

    <div className="analytics-block-heading">
      <h4>07 / Limitaciones y estudios futuros</h4>
    </div>

    <div className="analytics-methodology-final">
      <div className="analytics-methodology-limit">
        <span>LIMITACIONES DEL ESTUDIO</span>

        <h4>Alcance descriptivo</h4>

        <ul>
          <li>
            Cantidad limitada de registros disponibles.
          </li>

          <li>
            Los resultados no pueden generalizarse
            automáticamente a otros comercios.
          </li>

          <li>
            Los importes registrados no representan
            necesariamente ingresos cobrados ni ganancias.
          </li>

          <li>
            No se establecen relaciones causales
            ni predicciones comerciales.
          </li>
        </ul>
      </div>

      <div className="analytics-methodology-future">
        <span>EVOLUCIÓN DEL SISTEMA</span>

        <h4>Próximas investigaciones</h4>

        <ul>
          <li>
            Correlación entre variables comerciales.
          </li>

          <li>
            Modelos de regresión lineal.
          </li>

          <li>
            Análisis de tendencias temporales.
          </li>

          <li>
            Pronósticos de demanda con suficientes
            registros históricos y validación estadística.
          </li>
        </ul>
      </div>
    </div>

    {/* CIERRE */}

    <div className="analytics-methodology-closing">
      <span>MINILOOP / INTELIGENCIA COMERCIAL</span>

      <h3>De los datos a las decisiones</h3>

      <p>
        La estadística no consiste únicamente en calcular
        números, sino en transformar los datos en
        conocimiento que permita comprender problemas,
        fundamentar decisiones y evaluar resultados.
      </p>
    </div>

    <div className="analytics-study__footer">
      Fuente: base de datos PostgreSQL de MiniLoop.
      Resultados calculados a partir de los registros
      disponibles al momento de la consulta.
      Estudio de carácter descriptivo.
    </div>
  </Card>
</section>

          </>
        )}
      </section>
    </PageContainer>
  );
}
