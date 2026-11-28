import type { PedidosPorDiaResponse } from "../../services/api";

type Props = {
  datos: PedidosPorDiaResponse;
};

export default function PedidosEvolucionChart({ datos }: Props) {
  const evolucion = [...datos.evolucion].sort(
    (a, b) => a.fecha.localeCompare(b.fecha)
  );

  const total = datos.total;

  const formatearFecha = (fecha: string) =>
    fecha.split("-").reverse().join("/");

  const porcentaje = (cantidad: number) =>
    total > 0 ? (cantidad / total) * 100 : 0;

  const formatoPorcentaje = (valor: number) =>
    `${valor.toLocaleString("es-AR", {
      maximumFractionDigits: 2,
    })}%`;

  const maximo = Math.max(
    0,
    ...evolucion.map((item) => item.cantidad)
  );

  const diasMayorActividad = evolucion.filter(
    (item) => item.cantidad === maximo
  );

  const paso = Math.max(1, Math.ceil(maximo / 5));
  const limite = Math.max(paso, Math.ceil(maximo / paso) * paso);

  const marcas = Array.from(
    { length: limite / paso + 1 },
    (_, index) => index * paso
  );

  const anchoGrafico = Math.max(
    800,
    evolucion.length * 110 + 120
  );

  const izquierda = 80;
  const derecha = anchoGrafico - 50;
  const arriba = 35;
  const abajo = 240;

  const alto = abajo - arriba;
  const espacio =
    (derecha - izquierda) / Math.max(1, evolucion.length);

  const anchoBarra = Math.min(90, espacio * 0.55);

  const posicionY = (valor: number) =>
    abajo - (valor / limite) * alto;

  if (evolucion.length === 0 || total === 0) {
    return <p>No hay pedidos registrados para analizar.</p>;
  }

  return (
    <div className="analytics-evolution">

      {/* INDICADORES */}

      <div className="analytics-metrics">
        {[
          {
            titulo: "Pedidos registrados",
            valor: total,
            descripcion: "Total de operaciones analizadas.",
          },
          {
            titulo: "Fechas con actividad",
            valor: evolucion.length,
            descripcion: "Cantidad de fechas registradas.",
          },
          {
            titulo: "Máximo diario",
            valor: maximo,
            descripcion: "Mayor frecuencia diaria observada.",
          },
        ].map((item) => (
          <div
            className="analytics-metric"
            key={item.titulo}
          >
            <span>{item.titulo}</span>
            <strong>{item.valor}</strong>
            <small>{item.descripcion}</small>
          </div>
        ))}
      </div>

      {/* GRÁFICO */}

      <div className="analytics-block-heading">
        <h4>Diagrama de barras — Pedidos por fecha</h4>
        <p>
          Comparación de las frecuencias absolutas
          registradas en cada fecha.
        </p>
      </div>

      <div className="analytics-evolution__chart">
        <svg
          viewBox={`0 0 ${anchoGrafico} 330`}
          role="img"
          aria-label="Diagrama de barras de pedidos por fecha"
          style={{
            minWidth: Math.max(
              550,
              evolucion.length * 100
            ),
          }}
        >
          {marcas.map((marca) => (
            <g key={marca}>
              <line
                x1={izquierda}
                x2={derecha}
                y1={posicionY(marca)}
                y2={posicionY(marca)}
                stroke="#e2e8f0"
                strokeDasharray="4 4"
              />

              <text
                x={izquierda - 12}
                y={posicionY(marca) + 4}
                textAnchor="end"
                fontSize="12"
                fill="#64748b"
              >
                {marca}
              </text>
            </g>
          ))}

          {evolucion.map((item, index) => {
            const centro =
              izquierda + espacio * index + espacio / 2;

            const y = posicionY(item.cantidad);
            const destacado = item.cantidad === maximo;

            return (
              <g key={item.fecha}>
                <rect
                  x={centro - anchoBarra / 2}
                  y={y}
                  width={anchoBarra}
                  height={abajo - y}
                  rx="4"
                  fill={destacado ? "#4338ca" : "#6355e8"}
                >
                  <title>
                    {formatearFecha(item.fecha)}:
                    {" "}{item.cantidad} pedidos
                    {" · "}
                    {formatoPorcentaje(porcentaje(item.cantidad))}
                  </title>
                </rect>

                <text
                  x={centro}
                  y={y - 10}
                  textAnchor="middle"
                  fontSize="15"
                  fontWeight="600"
                  fill="#334155"
                >
                  {item.cantidad}
                </text>

                <text
                  x={centro}
                  y={abajo + 25}
                  textAnchor="middle"
                  fontSize="12"
                  fill="#64748b"
                >
                  {formatearFecha(item.fecha)}
                </text>
              </g>
            );
          })}

          <line
            x1={izquierda}
            x2={izquierda}
            y1={arriba}
            y2={abajo}
            stroke="#94a3b8"
            strokeWidth="1.5"
          />

          <line
            x1={izquierda}
            x2={derecha}
            y1={abajo}
            y2={abajo}
            stroke="#94a3b8"
            strokeWidth="1.5"
          />

          <text
            x={(izquierda + derecha) / 2}
            y="310"
            textAnchor="middle"
            fontSize="14"
            fill="#475569"
          >
            Fecha de registro
          </text>

          <text
            transform="translate(22 138) rotate(-90)"
            textAnchor="middle"
            fontSize="13"
            fill="#475569"
          >
            Cantidad de pedidos (fi)
          </text>
        </svg>
      </div>

      {/* TABLA DE FRECUENCIAS */}

      <div className="analytics-block-heading">
        <h4>Tabla de frecuencias por fecha</h4>
        <p>
          Distribución absoluta y relativa de los
          pedidos registrados.
        </p>
      </div>

      <div className="analytics-table-wrapper">
        <table className="analytics-table">
          <thead>
            <tr>
              <th>Fecha</th>
              <th>Frecuencia absoluta (fi)</th>
              <th>Frecuencia relativa (hi %)</th>
            </tr>
          </thead>

          <tbody>
            {evolucion.map((item) => (
              <tr
                key={item.fecha}
                className={
                  item.cantidad === maximo
                    ? "analytics-evolution__highlight"
                    : ""
                }
              >
                <td>{formatearFecha(item.fecha)}</td>
                <td>{item.cantidad}</td>
                <td>
                  {formatoPorcentaje(
                    porcentaje(item.cantidad)
                  )}
                </td>
              </tr>
            ))}
          </tbody>

          <tfoot>
            <tr>
              <td>Total</td>
              <td>{total}</td>
              <td>100%</td>
            </tr>
          </tfoot>
        </table>
      </div>

      {/* INTERPRETACIÓN Y APLICACIÓN */}

      <div className="analytics-insights">
        <div className="analytics-insight">
          <span>01 / FUNDAMENTO TEÓRICO</span>

          <h4>¿Qué estamos aplicando?</h4>

          <p>
            Estadística descriptiva mediante una
            variable cuantitativa discreta:
            cantidad de pedidos registrados por día.
          </p>

          <p>
            Utilizamos frecuencias absolutas,
            frecuencias relativas y diagramas de barras.
          </p>
        </div>

        <div className="analytics-insight">
          <span>02 / RESULTADO ESTADÍSTICO</span>

          <h4>¿Qué descubrimos?</h4>

          <p>
            La mayor frecuencia diaria registrada
            fue de <strong>{maximo} pedidos</strong>.
          </p>

          <p>
            {diasMayorActividad.length === 1
              ? "Fecha de mayor actividad: "
              : "Fechas de mayor actividad: "}

            <strong>
              {diasMayorActividad
                .map((item) => formatearFecha(item.fecha))
                .join(" · ")}
            </strong>.
          </p>

          <p>
            Cada una de estas fechas representa el{" "}
            <strong>
              {formatoPorcentaje(porcentaje(maximo))}
            </strong>{" "}
            del total de pedidos registrados.
          </p>
        </div>

        <div className="analytics-insight">
          <span>03 / PROBLEMÁTICA</span>

          <h4>¿Qué problema abordamos?</h4>

          <p>
            La falta de información histórica sobre
            la actividad comercial dificulta identificar
            períodos de mayor demanda y organizar
            adecuadamente los recursos disponibles.
          </p>
        </div>

        <div className="analytics-insight">
          <span>04 / APLICACIÓN COMERCIAL</span>

          <h4>¿Qué decisiones podemos tomar?</h4>

          <p>
            Orientar la planificación de stock,
            personal, preparación de pedidos y
            logística de entregas.
          </p>

          <p>
            Con más registros históricos podremos
            estudiar patrones de actividad y evaluar
            estrategias comerciales.
          </p>
        </div>
      </div>

      {/* FUENTE Y LIMITACIONES */}

      <div className="analytics-study__footer">
        <strong>Fuente:</strong> base de datos PostgreSQL
        de MiniLoop.

        <br />

        <strong>Universo analizado:</strong>{" "}
        {total} pedidos registrados en{" "}
        {evolucion.length} fechas.

        <br />

        <strong>Alcance:</strong> se muestran únicamente
        las fechas devueltas por el sistema. Las
        distancias entre barras no representan el
        tiempo transcurrido entre fechas.

        <br />

        <strong>Limitaciones:</strong> los registros
        disponibles no son suficientes para establecer
        tendencias temporales confiables ni predecir
        la demanda futura.
      </div>
    </div>
  );
}