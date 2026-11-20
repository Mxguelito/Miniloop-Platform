
import type { PedidosBoxplot } from "../../services/api";

interface Props {
  datos: PedidosBoxplot;
}

export default function PedidosBoxplotChart({ datos }: Props) {
  if (
    datos.cantidad === 0 ||
    datos.q1 === null ||
    datos.mediana === null ||
    datos.q3 === null ||
    datos.bigote_inferior === null ||
    datos.bigote_superior === null
  ) {
    return <p>No hay datos suficientes para mostrar el gráfico.</p>;
  }

  const {
    q1,
    mediana,
    q3,
    bigote_inferior,
    bigote_superior,
    atipicos,
  } = datos;

  // =========================
  // ESCALA DEL GRÁFICO
  // =========================

  const minimo = Math.min(bigote_inferior, ...atipicos);
  const maximo = Math.max(bigote_superior, ...atipicos);

  const rango = maximo - minimo;

  // Agregamos márgenes para mejorar la visualización
  const margen = rango > 0 ? rango * 0.08 : 100;

  const escalaMin = Math.max(0, minimo - margen);
  const escalaMax = maximo + margen;
  const amplitud = escalaMax - escalaMin || 1;

  const izquierda = 55;
  const derecha = 745;
  const ancho = derecha - izquierda;

  const posicion = (valor: number) =>
    izquierda + ((valor - escalaMin) / amplitud) * ancho;

  // =========================
  // FORMATO
  // =========================

  const moneda = (valor: number) =>
    valor.toLocaleString("es-AR", {
      style: "currency",
      currency: "ARS",
      maximumFractionDigits: 0,
    });

  const numero = (valor: number) =>
    valor.toLocaleString("es-AR", {
      maximumFractionDigits: 0,
    });

  // =========================
  // MARCAS DE LA ESCALA
  // =========================

  const cantidadMarcas = 5;

  const marcas = Array.from(
    { length: cantidadMarcas + 1 },
    (_, indice) =>
      escalaMin +
      (amplitud / cantidadMarcas) * indice
  );

  return (
    <div style={{ width: "100%", overflowX: "auto" }}>
      <svg
        viewBox="0 0 800 250"
        style={{
          width: "100%",
          minWidth: "500px",
          display: "block",
        }}
        role="img"
        aria-label="Diagrama de caja de importes de pedidos con escala en pesos argentinos"
      >
        {/* =========================
            LÍNEAS DE REFERENCIA
        ========================= */}

        {marcas.map((marca, indice) => (
          <g key={indice}>
            <line
              x1={posicion(marca)}
              y1="40"
              x2={posicion(marca)}
              y2="165"
              stroke="#e2e8f0"
              strokeDasharray="4 4"
            />

            <text
              x={posicion(marca)}
              y="185"
              fontSize="11"
              textAnchor="middle"
              fill="#64748b"
            >
              ${numero(marca)}
            </text>
          </g>
        ))}

        {/* EJE HORIZONTAL */}

        <line
          x1={izquierda}
          y1="165"
          x2={derecha}
          y2="165"
          stroke="#cbd5e1"
          strokeWidth="2"
        />

        {/* =========================
            BIGOTES
        ========================= */}

        <line
          x1={posicion(bigote_inferior)}
          y1="100"
          x2={posicion(bigote_superior)}
          y2="100"
          stroke="#5b4cf0"
          strokeWidth="3"
        />

        <line
          x1={posicion(bigote_inferior)}
          y1="80"
          x2={posicion(bigote_inferior)}
          y2="120"
          stroke="#5b4cf0"
          strokeWidth="3"
        />

        <line
          x1={posicion(bigote_superior)}
          y1="80"
          x2={posicion(bigote_superior)}
          y2="120"
          stroke="#5b4cf0"
          strokeWidth="3"
        />

        {/* =========================
            CAJA INTERCUARTÍLICA
        ========================= */}

        <rect
          x={posicion(q1)}
          y="65"
          width={Math.max(
            1,
            posicion(q3) - posicion(q1)
          )}
          height="70"
          rx="5"
          fill="#5b4cf0"
          fillOpacity="0.2"
          stroke="#5b4cf0"
          strokeWidth="3"
        />

        {/* MEDIANA */}

        <line
          x1={posicion(mediana)}
          y1="65"
          x2={posicion(mediana)}
          y2="135"
          stroke="#5b4cf0"
          strokeWidth="4"
        />

        {/* =========================
            VALORES ATÍPICOS
        ========================= */}

        {atipicos.map((valor, indice) => (
          <circle
            key={`${valor}-${indice}`}
            cx={posicion(valor)}
            cy="100"
            r="7"
            fill="#e58b27"
          >
            <title>
              {`Valor atípico: ${moneda(valor)}`}
            </title>
          </circle>
        ))}

        {/* =========================
            ETIQUETAS DE CUARTILES
        ========================= */}

        {[
          { nombre: "Q1", valor: q1 },
          { nombre: "Mediana", valor: mediana },
          { nombre: "Q3", valor: q3 },
        ].map((item) => (
          <g key={item.nombre}>
            <text
              x={posicion(item.valor)}
              y="49"
              fontSize="12"
              textAnchor="middle"
              fill="#334155"
              fontWeight="600"
            >
              {item.nombre}
            </text>
          </g>
        ))}

        {/* TÍTULO DEL EJE */}

        <text
          x="400"
          y="225"
          textAnchor="middle"
          fontSize="13"
          fill="#64748b"
        >
          Importe de pedidos (ARS)
        </text>
      </svg>

      {/* RESUMEN ESTADÍSTICO */}

      <p className="admin-chart__footer">
        {datos.cantidad} pedidos analizados ·{" "}
        {atipicos.length} valores atípicos detectados
      </p>
    </div>
  );
}
