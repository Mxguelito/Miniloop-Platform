
import "../../styles/components/analytics.css";
import { useState } from "react";
import type { ProductosVentas } from "../../services/api";

type Props = {
  datos: ProductosVentas;
};

const moneda = (valor: number) =>
  valor.toLocaleString("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 2,
  });

const numero = (valor: number) =>
  valor.toLocaleString("es-AR", {
    maximumFractionDigits: 2,
  });

export default function ProductosParetoChart({
  datos,
}: Props) {
  const [criterio, setCriterio] = useState<
    "unidades" | "importe"
  >("unidades");

  const porUnidades = criterio === "unidades";

  const filas = porUnidades
    ? datos.pareto_unidades
    : datos.pareto_importes;

  const total = porUnidades
    ? datos.total_unidades
    : datos.total_importe;

  if (filas.length === 0 || total <= 0) {
    return (
      <section className="analytics-study">
        <h3>Análisis de Pareto</h3>
        <p>
          No existen ventas suficientes en pedidos
          entregados para realizar este análisis.
        </p>
      </section>
    );
  }

  const indiceCorte = filas.findIndex(
    (fila) => fila.porcentaje_acumulado >= 80
  );

  const cantidadPrioritaria =
    indiceCorte === -1
      ? filas.length
      : indiceCorte + 1;

  const prioritarios = filas.slice(
    0,
    cantidadPrioritaria
  );

  const concentracion =
    prioritarios[prioritarios.length - 1]
      .porcentaje_acumulado;

  const porcentajeProductos =
    (cantidadPrioritaria / filas.length) * 100;

  const ancho = Math.max(
    720,
    filas.length * 110 + 130
  );

  const alto = 330;

  const izquierda = 65;
  const derecha = ancho - 65;
  const arriba = 35;
  const abajo = 255;

  const anchoGrafico = derecha - izquierda;
  const altoGrafico = abajo - arriba;

  const espacio = anchoGrafico / filas.length;
  const anchoBarra = Math.min(espacio * 0.62, 65);

  const posicionX = (indice: number) =>
    izquierda + espacio * indice + espacio / 2;

  const posicionY = (porcentaje: number) =>
    abajo - (porcentaje / 100) * altoGrafico;

  const puntos = filas
    .map(
      (fila, indice) =>
        `${posicionX(indice)},${posicionY(
          fila.porcentaje_acumulado
        )}`
    )
    .join(" ");

  return (
    <section className="analytics-pareto">

      <header className="analytics-study__header">
        <span className="analytics-study__eyebrow">
          INTELIGENCIA COMERCIAL
        </span>

        <h3>Análisis de Pareto</h3>

        <p>
          Identificamos los productos que concentran
          la mayor participación comercial de MiniLoop.
        </p>
      </header>

      <div className="analytics-switch">
        <button
          type="button"
          className={
            porUnidades
              ? "analytics-switch__button is-active"
              : "analytics-switch__button"
          }
          onClick={() => setCriterio("unidades")}
        >
          Por unidades
        </button>

        <button
          type="button"
          className={
            !porUnidades
              ? "analytics-switch__button is-active"
              : "analytics-switch__button"
          }
          onClick={() => setCriterio("importe")}
        >
          Por importe
        </button>
      </div>

      <div className="analytics-metrics">

        <div className="analytics-metric">
          <span>
            {porUnidades
              ? "Unidades vendidas"
              : "Importe comercial"}
          </span>

          <strong>
            {porUnidades
              ? numero(total)
              : moneda(total)}
          </strong>
        </div>

        <div className="analytics-metric">
          <span>Productos prioritarios</span>

          <strong>
            {cantidadPrioritaria} de {filas.length}
          </strong>
        </div>

        <div className="analytics-metric">
          <span>Concentración acumulada</span>

          <strong>
            {numero(concentracion)}%
          </strong>
        </div>

      </div>

      <div className="analytics-graph">
        <svg
          viewBox={`0 0 ${ancho} ${alto}`}
          style={{
            width: "100%",
            minWidth: ancho,
            display: "block",
          }}
          role="img"
          aria-label="Diagrama de Pareto de productos"
        >

          {[0, 20, 40, 60, 80, 100].map(
            (valor) => (
              <g key={valor}>
                <line
                  x1={izquierda}
                  x2={derecha}
                  y1={posicionY(valor)}
                  y2={posicionY(valor)}
                  stroke="#e2e8f0"
                  strokeDasharray="5 5"
                />

                <text
                  x={izquierda - 12}
                  y={posicionY(valor) + 4}
                  textAnchor="end"
                  fontSize="12"
                  fill="#64748b"
                >
                  {valor}%
                </text>

                <text
                  x={derecha + 12}
                  y={posicionY(valor) + 4}
                  fontSize="12"
                  fill="#b45309"
                >
                  {valor}%
                </text>
              </g>
            )
          )}

          <line
            x1={izquierda}
            x2={derecha}
            y1={abajo}
            y2={abajo}
            stroke="#94a3b8"
          />

          <text
            x={izquierda}
            y={18}
            fontSize="12"
            fill="#64748b"
          >
            Participación individual
          </text>

          <text
            x={derecha}
            y={18}
            textAnchor="end"
            fontSize="12"
            fill="#b45309"
          >
            Participación acumulada
          </text>

          {filas.map((fila, indice) => {
            const x = posicionX(indice);

            const y = posicionY(
              fila.frecuencia_relativa
            );

            return (
              <g key={fila.producto_id}>
                <rect
                  x={x - anchoBarra / 2}
                  y={y}
                  width={anchoBarra}
                  height={Math.max(0, abajo - y)}
                  rx={5}
                  fill={
                    indice < cantidadPrioritaria
                      ? "#6355e8"
                      : "#c4b5fd"
                  }
                >
                  <title>
                    {fila.nombre}:{" "}
                    {numero(fila.frecuencia_relativa)}%
                  </title>
                </rect>

                <text
                  x={x}
                  y={y - 9}
                  textAnchor="middle"
                  fontSize="12"
                  fontWeight="600"
                  fill="#475569"
                >
                  {numero(fila.frecuencia_relativa)}%
                </text>

                <text
                  x={x}
                  y={abajo + 24}
                  textAnchor="middle"
                  fontSize="12"
                  fill="#475569"
                >
                  <title>{fila.nombre}</title>

                  {fila.nombre.length > 13
                    ? `${fila.nombre.slice(0, 12)}…`
                    : fila.nombre}
                </text>
              </g>
            );
          })}

          <line
            x1={izquierda}
            x2={derecha}
            y1={posicionY(80)}
            y2={posicionY(80)}
            stroke="#f59e0b"
            strokeWidth="1.5"
            strokeDasharray="7 5"
          />

          <polyline
            points={puntos}
            fill="none"
            stroke="#f59e0b"
            strokeWidth="3"
            strokeLinejoin="round"
          />

          {filas.map((fila, indice) => (
            <circle
              key={fila.producto_id}
              cx={posicionX(indice)}
              cy={posicionY(
                fila.porcentaje_acumulado
              )}
              r={5}
              fill="#f59e0b"
              stroke="#ffffff"
              strokeWidth="2"
            >
              <title>
                Acumulado:{" "}
                {numero(fila.porcentaje_acumulado)}%
              </title>
            </circle>
          ))}

          <text
            x={ancho / 2}
            y={alto - 12}
            textAnchor="middle"
            fontSize="13"
            fill="#64748b"
          >
            Productos ordenados de mayor a menor
            participación
          </text>

        </svg>
      </div>

      <div className="analytics-legend">

        <span>
          <i style={{ background: "#6355e8" }} />
          Productos prioritarios
        </span>

        <span>
          <i style={{ background: "#c4b5fd" }} />
          Productos restantes
        </span>

        <span>
          <i style={{ background: "#f59e0b" }} />
          Porcentaje acumulado
        </span>

      </div>

      <div className="analytics-table-wrapper">

        <table className="analytics-table">

          <thead>
            <tr>
              <th>Producto</th>
              <th>Comercio</th>
              <th>Unidades</th>
              <th>Importe</th>
              <th>hi (%)</th>
              <th>Hi (%)</th>
            </tr>
          </thead>

          <tbody>
            {filas.map((fila, indice) => (
              <tr
                key={fila.producto_id}
                className={
                  indice < cantidadPrioritaria
                    ? "analytics-table__priority"
                    : ""
                }
              >
                <td>{fila.nombre}</td>
                <td>{fila.comercio}</td>
                <td>{numero(fila.unidades)}</td>
                <td>{moneda(fila.importe)}</td>

                <td>
                  {numero(fila.frecuencia_relativa)}%
                </td>

                <td>
                  {numero(fila.porcentaje_acumulado)}%
                </td>
              </tr>
            ))}
          </tbody>

        </table>
      </div>

      <div className="analytics-insights">

        <article className="analytics-insight">
          <span>01 — FUNDAMENTO ESTADÍSTICO</span>

          <h4>Distribución y concentración</h4>

          <p>
            {porUnidades
              ? "Aplicamos frecuencias absolutas, relativas y acumuladas sobre las unidades vendidas."
              : "Calculamos la participación monetaria individual y acumulada de cada producto."}
          </p>
        </article>

        <article className="analytics-insight">
          <span>02 — INTERPRETACIÓN</span>

          <h4>Concentración comercial</h4>

          <p>
            El {numero(porcentajeProductos)}% de los
            productos con ventas registradas concentra
            el {numero(concentracion)}%{" "}
            {porUnidades
              ? "de las unidades vendidas."
              : "del importe comercial."}
          </p>

          <p>
            Productos prioritarios:{" "}
            {prioritarios
              .map((producto) => producto.nombre)
              .join(", ")}.
          </p>
        </article>

        <article className="analytics-insight">
          <span>03 — DECISIÓN COMERCIAL</span>

          <h4>¿Qué podemos hacer?</h4>

          <p>
            {porUnidades
              ? "Priorizar el control de stock y evaluar la reposición de los productos con mayor demanda observada."
              : "Evaluar promociones y estrategias comerciales sobre los productos con mayor participación monetaria, considerando sus costos."}
          </p>
        </article>

        <article className="analytics-insight">
          <span>04 — EVALUACIÓN POSTERIOR</span>

          <h4>Medición de resultados</h4>

          <p>
            Comparar la distribución comercial en
            períodos posteriores para evaluar los
            resultados de las decisiones adoptadas.
          </p>
        </article>

      </div>

      <footer className="analytics-study__footer">
        Fuente: base de datos de MiniLoop.
        Universo analizado: {datos.pedidos_entregados}{" "}
        pedidos entregados. El umbral del 80% es un
        criterio de priorización, no una proporción
        universal.
      </footer>

    </section>
  );
}
