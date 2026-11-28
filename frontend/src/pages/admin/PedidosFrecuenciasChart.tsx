import type { PedidosFrecuencias } from "../../services/api";

interface Props {
  datos: PedidosFrecuencias;
}

export default function PedidosFrecuenciasChart({ datos }: Props) {
  if (datos.cantidad === 0 || datos.intervalos.length === 0) {
    return <p>No hay pedidos para analizar.</p>;
  }

  // =========================
  // FORMATO DE DATOS
  // =========================

  const numero = (valor: number) =>
    valor.toLocaleString("es-AR", {
      maximumFractionDigits: 2,
    });

  const moneda = (valor: number) => `$ ${numero(valor)}`;

  const porcentaje = (valor: number) =>
    `${numero(valor * 100)}%`;

  // =========================
  // ANÁLISIS ESTADÍSTICO
  // =========================

  const intervalos = datos.intervalos;

  const minimo = intervalos[0].limite_inferior;

  const maximoImporte =
    intervalos[intervalos.length - 1].limite_superior;

  const rango = maximoImporte - minimo;

  const maximo = Math.max(
    ...intervalos.map((item) => item.frecuencia_absoluta)
  );

  const intervalosModales = intervalos.filter(
    (item) => item.frecuencia_absoluta === maximo
  );

  const cantidadModal = intervalosModales.reduce(
    (total, item) => total + item.frecuencia_absoluta,
    0
  );

  const concentracionModal = cantidadModal / datos.cantidad;

  const totalFrecuencias = intervalos.reduce(
    (total, item) => total + item.frecuencia_absoluta,
    0
  );

  const describirIntervalo = (
    item: PedidosFrecuencias["intervalos"][number]
  ) => {
    const ultimo = item === intervalos[intervalos.length - 1];

    if (item.limite_inferior === item.limite_superior) {
      return moneda(item.limite_inferior);
    }

    return `${moneda(item.limite_inferior)} hasta ${
      ultimo ? "" : "menos de "
    }${moneda(item.limite_superior)}`;
  };

  const descripcionIntervalos = intervalosModales
    .map(describirIntervalo)
    .join("; ");

  // =========================
  // ESCALA DEL HISTOGRAMA
  // =========================

  const izquierda = 80;
  const derecha = 750;
  const arriba = 40;
  const abajo = 235;

  const ancho = derecha - izquierda;
  const alto = abajo - arriba;

  const anchoBarra = ancho / intervalos.length;

  const paso = Math.max(1, Math.ceil(maximo / 6));

  const escalaMaxima = Math.max(
    paso,
    Math.ceil(maximo / paso) * paso
  );

  const marcas = Array.from(
    { length: escalaMaxima / paso + 1 },
    (_, indice) => indice * paso
  );

  const posicionY = (valor: number) =>
    abajo - (valor / escalaMaxima) * alto;

  const limites = [
    ...intervalos.map((item) => item.limite_inferior),
    maximoImporte,
  ];

  // =========================
  // INTERFAZ
  // =========================

  return (
    <div className="frequency-study">

      {/* INDICADORES PRINCIPALES */}

      <div className="frequency-metrics">
        {[
          {
            codigo: "N",
            titulo: "Observaciones",
            valor: numero(datos.cantidad),
            descripcion: "Pedidos analizados.",
          },
          {
            codigo: "K",
            titulo: "Intervalos",
            valor: numero(datos.numero_intervalos),
            descripcion: "Clases de la distribución.",
          },
          {
            codigo: "A",
            titulo: "Amplitud",
            valor: rango === 0
              ? "No aplica"
              : moneda(datos.amplitud ?? 0),
            descripcion: "Ancho de cada intervalo.",
          },
          {
            codigo: "R",
            titulo: "Rango",
            valor: moneda(rango),
            descripcion: "Diferencia entre máximo y mínimo.",
          },
        ].map((item) => (
          <article
            key={item.codigo}
            className="frequency-metric"
          >
            <span className="frequency-symbol">
              {item.codigo}
            </span>

            <span className="frequency-metric__label">
              {item.titulo}
            </span>

            <strong>{item.valor}</strong>

            <small>{item.descripcion}</small>
          </article>
        ))}
      </div>

      {/* PRINCIPAL HALLAZGO */}

      <div className="frequency-highlight">
        <span className="frequency-eyebrow">
          PRINCIPAL HALLAZGO
        </span>

        <div className="frequency-highlight__content">
          <strong className="frequency-highlight__value">
            {porcentaje(concentracionModal)}
          </strong>

          <div>
            <h3>Concentración de pedidos</h3>

            <p>
              {cantidadModal} de los {datos.cantidad} pedidos
              se concentran en{" "}
              {intervalosModales.length === 1
                ? "el intervalo"
                : "los intervalos"}{" "}
              de mayor frecuencia.
            </p>

            <strong>{descripcionIntervalos}</strong>
          </div>
        </div>

        <div
          className="frequency-progress"
          role="progressbar"
          aria-label="Concentración en clases modales"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={concentracionModal * 100}
        >
          <div
            className="frequency-progress__fill"
            style={{
              width: `${concentracionModal * 100}%`,
            }}
          />
        </div>

        <small>
          {intervalosModales.length === 1
            ? "Clase modal de la distribución."
            : "Clases modales empatadas en frecuencia."}
        </small>
      </div>

      {/* HISTOGRAMA */}

      <section className="frequency-panel">
        <div className="frequency-heading">
          <span className="frequency-eyebrow">
            01 / REPRESENTACIÓN GRÁFICA
          </span>

          <h3>Histograma de importes</h3>

          <p>
            Distribución de las frecuencias absolutas
            de los pedidos agrupados por importe.
          </p>
        </div>

        {rango === 0 ? (
          <p>
            Todos los pedidos tienen el mismo importe:
            {" "}{moneda(minimo)}. No existe dispersión
            monetaria para representar mediante intervalos.
          </p>
        ) : (
          <>
            <div className="frequency-chart">
              <svg
                viewBox="0 0 800 315"
                role="img"
                aria-label="Histograma de importes de pedidos"
                style={{
                  minWidth: `${Math.max(
                    550,
                    intervalos.length * 95
                  )}px`,
                }}
              >
                {/* CUADRÍCULA */}

                {marcas.map((marca) => (
                  <g key={marca}>
                    <line
                      x1={izquierda}
                      x2={derecha}
                      y1={posicionY(marca)}
                      y2={posicionY(marca)}
                      stroke="#dbe3ef"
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

                {/* BARRAS CONTIGUAS */}

                {intervalos.map((item, index) => {
                  const x = izquierda + index * anchoBarra;

                  const y = posicionY(
                    item.frecuencia_absoluta
                  );

                  const esModal =
                    item.frecuencia_absoluta === maximo;

                  return (
                    <g key={index}>
                      <rect
                        x={x}
                        y={y}
                        width={anchoBarra}
                        height={abajo - y}
                        fill={
                          esModal ? "#5b4cf0" : "#b8aff5"
                        }
                        stroke="#ffffff"
                        strokeWidth="0.8"
                      >
                        <title>
                          {describirIntervalo(item)}
                          {`: ${item.frecuencia_absoluta} pedidos`}
                        </title>
                      </rect>

                      <text
                        x={x + anchoBarra / 2}
                        y={y - 10}
                        textAnchor="middle"
                        fontSize="14"
                        fontWeight="700"
                        fill="#334155"
                      >
                        {item.frecuencia_absoluta}
                      </text>
                    </g>
                  );
                })}

                {/* EJES */}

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

                {/* LÍMITES */}

                {limites.map((limite, index) => (
                  <text
                    key={index}
                    x={izquierda + index * anchoBarra}
                    y={abajo + 22}
                    textAnchor="middle"
                    fontSize="11"
                    fill="#64748b"
                  >
                    {numero(limite)}
                  </text>
                ))}

                <text
                  x={(izquierda + derecha) / 2}
                  y="292"
                  textAnchor="middle"
                  fontSize="14"
                  fill="#475569"
                >
                  Importe de pedidos (ARS)
                </text>

                <text
                  transform="translate(22 135) rotate(-90)"
                  textAnchor="middle"
                  fontSize="13"
                  fill="#475569"
                >
                  Frecuencia absoluta (fi)
                </text>
              </svg>
            </div>

            <div className="frequency-legend">
              <span>
                <i className="frequency-legend__modal" />
                Clase modal
              </span>

              <span>
                <i className="frequency-legend__normal" />
                Otros intervalos
              </span>
            </div>
          </>
        )}
      </section>

      {/* TABLA DE FRECUENCIAS */}

      <section className="frequency-panel">
        <div className="frequency-heading">
          <span className="frequency-eyebrow">
            02 / ORGANIZACIÓN DE DATOS
          </span>

          <h3>Tabla de distribución de frecuencias</h3>

          <p>
            Variable cuantitativa: importe monetario de
            los pedidos, tratado como continuo para
            construir los intervalos.
          </p>
        </div>

        <div className="frequency-table-wrapper">
          <table className="frequency-table">
            <thead>
              <tr>
                {[
                  "Intervalo ($)",
                  "Marca (xi)",
                  "fi",
                  "hi (%)",
                  "Fi",
                  "Hi (%)",
                ].map((titulo) => (
                  <th key={titulo}>{titulo}</th>
                ))}
              </tr>
            </thead>

            <tbody>
              {intervalos.map((item, index) => (
                <tr
                  key={index}
                  className={
                    item.frecuencia_absoluta === maximo
                      ? "frequency-table__modal"
                      : ""
                  }
                >
                  <td>
                    [{numero(item.limite_inferior)}
                    {" – "}
                    {numero(item.limite_superior)}
                    {index === intervalos.length - 1
                      ? "]"
                      : ")"}
                  </td>

                  <td>{numero(item.marca_clase)}</td>

                  <td>{item.frecuencia_absoluta}</td>

                  <td>
                    {porcentaje(item.frecuencia_relativa)}
                  </td>

                  <td>{item.frecuencia_acumulada}</td>

                  <td>
                    {porcentaje(
                      item.frecuencia_relativa_acumulada
                    )}
                  </td>
                </tr>
              ))}
            </tbody>

            <tfoot>
              <tr>
                <td>Total</td>
                <td>—</td>
                <td>{totalFrecuencias}</td>
                <td>
                  {porcentaje(
                    totalFrecuencias / datos.cantidad
                  )}
                </td>
                <td>—</td>
                <td>—</td>
              </tr>
            </tfoot>
          </table>
        </div>

        <p className="frequency-note">
          Los intervalos incluyen su límite inferior y
          excluyen el superior, excepto el último,
          que incluye ambos límites.
        </p>
      </section>

      {/* FRECUENCIAS ACUMULADAS */}

      <section className="frequency-panel">
        <div className="frequency-heading">
          <span className="frequency-eyebrow">
            03 / CONCENTRACIÓN ACUMULADA
          </span>

          <h3>¿Hasta qué importe se concentran los pedidos?</h3>

          <p>
            La frecuencia relativa acumulada permite
            identificar qué proporción de los pedidos
            se encuentra por debajo de cada límite.
          </p>
        </div>

        <div className="frequency-accumulated">
          {intervalos.map((item, index) => (
            <div
              className="frequency-accumulated__item"
              key={index}
            >
              <div className="frequency-accumulated__label">
                <span>
                  {index === intervalos.length - 1
                    ? "Hasta"
                    : "Menos de"}{" "}
                  {moneda(item.limite_superior)}
                </span>

                <strong>
                  {porcentaje(
                    item.frecuencia_relativa_acumulada
                  )}
                </strong>
              </div>

              <div className="frequency-progress">
                <div
                  className="frequency-progress__fill"
                  style={{
                    width: `${
                      item.frecuencia_relativa_acumulada * 100
                    }%`,
                  }}
                />
              </div>

              <small>
                {item.frecuencia_acumulada} de{" "}
                {datos.cantidad} pedidos acumulados.
              </small>
            </div>
          ))}
        </div>
      </section>

      {/* FUNDAMENTO ESTADÍSTICO */}

      <section className="frequency-panel">
        <div className="frequency-heading">
          <span className="frequency-eyebrow">
            04 / FUNDAMENTO ESTADÍSTICO
          </span>

          <h3>¿Cómo construimos la distribución?</h3>

          <p>
            Aplicamos procedimientos estadísticos para
            transformar los importes individuales en
            información organizada.
          </p>
        </div>

        <div className="frequency-methods">
          {[
            {
              codigo: "01",
              titulo: "Regla de Sturges",
              formula: "k = ⌈1 + log₂(n)⌉",
              calculo: rango === 0
                ? "Una clase: todos los importes son iguales."
                : `k = ⌈1 + log₂(${datos.cantidad})⌉`,
              resultado: `${datos.numero_intervalos} intervalos`,
              descripcion:
                "Establece la cantidad de clases para agrupar los datos.",
            },
            {
              codigo: "02",
              titulo: "Rango",
              formula: "R = Máximo − Mínimo",
              calculo: `${moneda(maximoImporte)} − ${moneda(minimo)}`,
              resultado: moneda(rango),
              descripcion:
                "Determina la extensión total de los importes.",
            },
            {
              codigo: "03",
              titulo: "Amplitud de clase",
              formula: "A = R / k",
              calculo: `${moneda(rango)} / ${datos.numero_intervalos}`,
              resultado: rango === 0
                ? "Sin dispersión"
                : moneda(datos.amplitud ?? 0),
              descripcion:
                "Establece el ancho de los intervalos.",
            },
          ].map((item) => (
            <article
              key={item.codigo}
              className="frequency-method"
            >
              <span className="frequency-symbol">
                {item.codigo}
              </span>

              <h4>{item.titulo}</h4>

              <div className="frequency-formula">
                {item.formula}
              </div>

              <p>{item.calculo}</p>

              <strong className="frequency-method__result">
                {item.resultado}
              </strong>

              <small>{item.descripcion}</small>
            </article>
          ))}
        </div>

        <h4 className="frequency-subtitle">
          Referencias estadísticas
        </h4>

        <div className="frequency-references">
          {[
            {
              simbolo: "xi",
              titulo: "Marca de clase",
              descripcion: "Punto medio del intervalo.",
              formula: "xi = (Li + Ls) / 2",
            },
            {
              simbolo: "fi",
              titulo: "Frecuencia absoluta",
              descripcion: "Cantidad de pedidos por intervalo.",
              formula: "fi = conteo",
            },
            {
              simbolo: "hi",
              titulo: "Frecuencia relativa",
              descripcion: "Proporción respecto del total.",
              formula: "hi = fi / n",
            },
            {
              simbolo: "Fi",
              titulo: "Frecuencia absoluta acumulada",
              descripcion: "Cantidad acumulada de pedidos.",
              formula: "Fi = Σ fi",
            },
            {
              simbolo: "Hi",
              titulo: "Frecuencia relativa acumulada",
              descripcion: "Proporción acumulada de pedidos.",
              formula: "Hi = Fi / n",
            },
          ].map((item) => (
            <article
              className="frequency-reference"
              key={item.simbolo}
            >
              <span className="frequency-symbol">
                {item.simbolo}
              </span>

              <div>
                <h4>{item.titulo}</h4>

                <p>{item.descripcion}</p>

                <small>{item.formula}</small>
              </div>
            </article>
          ))}
        </div>

        <p className="frequency-note">
          Las frecuencias relativas hi y Hi se expresan
          como porcentajes en la tabla.
        </p>
      </section>

      {/* INTELIGENCIA COMERCIAL */}

      <section className="frequency-panel">
        <div className="frequency-heading">
          <span className="frequency-eyebrow">
            05 / INTELIGENCIA COMERCIAL
          </span>

          <h3>De los datos a las decisiones</h3>

          <p>
            Aplicamos la estadística descriptiva para
            comprender las operaciones de MiniLoop.
          </p>
        </div>

        <div className="frequency-insights">
          {[
            {
              codigo: "01",
              categoria: "CONOCIMIENTO",
              titulo: "¿Qué estamos aplicando?",
              descripcion:
                "Distribución de frecuencias agrupadas, regla de Sturges, marca de clase, frecuencias absolutas, relativas, acumuladas e histograma.",
            },
            {
              codigo: "02",
              categoria: "PROBLEMÁTICA",
              titulo: "¿Qué problema abordamos?",
              descripcion:
                "La dificultad de identificar los niveles de compra más frecuentes cuando los importes se observan individualmente.",
            },
            {
              codigo: "03",
              categoria: "RESULTADO",
              titulo: "¿Qué descubrimos?",
              descripcion:
                `El ${porcentaje(concentracionModal)} de los pedidos se concentra en las clases de mayor frecuencia: ${descripcionIntervalos}.`,
            },
            {
              codigo: "04",
              categoria: "DECISIÓN",
              titulo: "¿Cómo lo aprovechamos?",
              descripcion:
                "Podemos evaluar promociones, diseñar combos y orientar estrategias de precios según los rangos de compra observados.",
            },
          ].map((item) => (
            <article
              className="frequency-insight"
              key={item.codigo}
            >
              <div className="frequency-insight__top">
                <span className="frequency-symbol">
                  {item.codigo}
                </span>

                <span className="frequency-eyebrow">
                  {item.categoria}
                </span>
              </div>

              <h4>{item.titulo}</h4>

              <p>{item.descripcion}</p>
            </article>
          ))}
        </div>
      </section>

      {/* METODOLOGÍA Y ALCANCE */}

      <footer className="frequency-footer">
        <p>
          <strong>Fuente:</strong> base de datos PostgreSQL
          de MiniLoop.
        </p>

        <p>
          <strong>Universo analizado:</strong>{" "}
          {datos.cantidad} pedidos registrados con importe.
        </p>

        <p>
          <strong>Alcance:</strong> análisis descriptivo de
          los importes registrados, independientemente
          del estado del pedido. No representan
          necesariamente ingresos cobrados ni permiten
          garantizar el comportamiento de compras futuras.
        </p>
      </footer>
    </div>
  );
}