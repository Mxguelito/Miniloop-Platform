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
    return (
      <p>No hay datos suficientes para mostrar el gráfico.</p>
    );
  }

  const {
    cantidad,
    q1,
    mediana,
    q3,
    bigote_inferior,
    bigote_superior,
    atipicos,
  } = datos;

  /* =========================
     MEDIDAS ESTADÍSTICAS
  ========================= */

  const ric = q3 - q1;

  const limiteInferior = q1 - 1.5 * ric;

  const limiteSuperior = q3 + 1.5 * ric;

  const porcentajeAtipicos =
    (atipicos.length / cantidad) * 100;

  const moneda = (valor: number) =>
    valor.toLocaleString("es-AR", {
      style: "currency",
      currency: "ARS",
      maximumFractionDigits: 2,
    });

  const porcentaje = (valor: number) =>
    `${valor.toLocaleString("es-AR", {
      maximumFractionDigits: 2,
    })}%`;

  /* =========================
     ESCALA DEL GRÁFICO
  ========================= */

  const minimo = Math.min(
    bigote_inferior,
    ...atipicos
  );

  const maximo = Math.max(
    bigote_superior,
    ...atipicos,
    limiteSuperior
  );

  const rango = maximo - minimo;

  const margen = rango > 0 ? rango * 0.08 : 100;

  const escalaMin = Math.min(0, minimo);

  const escalaMax = maximo + margen;

  const amplitud = escalaMax - escalaMin || 1;

  const izquierda = 85;

  const derecha = 815;

  const ancho = derecha - izquierda;

  const posicion = (valor: number) =>
    izquierda +
    ((valor - escalaMin) / amplitud) * ancho;

  const marcas = Array.from(
    { length: 6 },
    (_, indice) =>
      escalaMin + (amplitud / 5) * indice
  );

  /* =========================
     INDICADORES
  ========================= */

  const indicadores = [
    {
      nombre: "Primer cuartil (Q1)",
      valor: q1,
      descripcion: "Percentil 25 de la distribución.",
    },
    {
      nombre: "Mediana (Q2)",
      valor: mediana,
      descripcion: "Valor central de los importes.",
    },
    {
      nombre: "Tercer cuartil (Q3)",
      valor: q3,
      descripcion: "Percentil 75 de la distribución.",
    },
    {
      nombre: "Rango intercuartílico",
      valor: ric,
      descripcion: "Amplitud del intervalo central.",
    },
  ];

  return (
    <div className="analytics-boxplot">

      {/* =========================
          RESUMEN ESTADÍSTICO
      ========================= */}

      <div className="analytics-boxplot__summary">

        <div className="analytics-metric">
          <span>Pedidos analizados</span>

          <strong>{cantidad}</strong>

          <small>
            Total de observaciones analizadas.
          </small>
        </div>

        <div className="analytics-metric analytics-boxplot__metric--warning">
          <span>Valores atípicos</span>

          <strong>{atipicos.length}</strong>

          <small>
            Importes fuera de los límites de Tukey.
          </small>
        </div>

        <div className="analytics-metric analytics-boxplot__metric--warning">
          <span>Proporción atípica</span>

          <strong>
            {porcentaje(porcentajeAtipicos)}
          </strong>

          <small>
            Porcentaje de observaciones atípicas.
          </small>
        </div>

      </div>

      {/* =========================
          GRÁFICO
      ========================= */}

      <div className="analytics-boxplot__chart">

        <div className="analytics-block-heading">
          <h4>Distribución de los importes</h4>

          <p>
            Representación de los cuartiles, la mediana,
            los bigotes y los valores atípicos.
          </p>
        </div>

        <div className="analytics-boxplot__scroll">

          <svg
            viewBox="0 0 900 300"
            className="analytics-boxplot__svg"
            role="img"
            aria-label="Diagrama de caja y bigotes de los importes de pedidos"
          >

            {/* LÍNEAS DE REFERENCIA */}

            {marcas.map((marca, indice) => (
              <g key={indice}>
                <line
                  x1={posicion(marca)}
                  y1="65"
                  x2={posicion(marca)}
                  y2="220"
                  stroke="#dbe3ef"
                  strokeDasharray="4 4"
                />

                <text
                  x={posicion(marca)}
                  y="243"
                  fontSize="11"
                  textAnchor="middle"
                  fill="#64748b"
                >
                  {moneda(marca)}
                </text>
              </g>
            ))}

            {/* EJE HORIZONTAL */}

            <line
              x1={izquierda}
              y1="220"
              x2={derecha}
              y2="220"
              stroke="#cbd5e1"
              strokeWidth="2"
            />

            {/* LÍMITES DE TUKEY */}

            {[
              {
                nombre: "Límite inferior",
                valor: limiteInferior,
              },
              {
                nombre: "Límite superior",
                valor: limiteSuperior,
              },
            ]
              .filter(
                (item) =>
                  item.valor >= escalaMin &&
                  item.valor <= escalaMax
              )
              .map((item) => (
                <g key={item.nombre}>
                  <line
                    x1={posicion(item.valor)}
                    y1="65"
                    x2={posicion(item.valor)}
                    y2="210"
                    stroke="#d97706"
                    strokeWidth="1.5"
                    strokeDasharray="6 5"
                  >
                    <title>
                      {item.nombre}: {moneda(item.valor)}
                    </title>
                  </line>

                  <text
                    x={posicion(item.valor)}
                    y="57"
                    fontSize="10"
                    textAnchor="middle"
                    fill="#b45309"
                  >
                    {item.nombre}
                  </text>
                </g>
              ))}

            {/* BIGOTE INFERIOR */}

            <line
              x1={posicion(bigote_inferior)}
              y1="140"
              x2={posicion(q1)}
              y2="140"
              stroke="#6355e8"
              strokeWidth="3"
            />

            {/* BIGOTE SUPERIOR */}

            <line
              x1={posicion(q3)}
              y1="140"
              x2={posicion(bigote_superior)}
              y2="140"
              stroke="#6355e8"
              strokeWidth="3"
            />

            {/* EXTREMOS DE LOS BIGOTES */}

            {[bigote_inferior, bigote_superior].map(
              (valor, indice) => (
                <line
                  key={indice}
                  x1={posicion(valor)}
                  y1="120"
                  x2={posicion(valor)}
                  y2="160"
                  stroke="#6355e8"
                  strokeWidth="3"
                >
                  <title>{moneda(valor)}</title>
                </line>
              )
            )}

            {/* CAJA INTERCUARTÍLICA */}

            <rect
              x={posicion(q1)}
              y="100"
              width={Math.max(
                1,
                posicion(q3) - posicion(q1)
              )}
              height="80"
              rx="5"
              fill="#ddd6fe"
              stroke="#6355e8"
              strokeWidth="3"
            >
              <title>
                Intervalo central: {moneda(q1)} a{" "}
                {moneda(q3)}
              </title>
            </rect>

            {/* MEDIANA */}

            <line
              x1={posicion(mediana)}
              y1="100"
              x2={posicion(mediana)}
              y2="180"
              stroke="#4338ca"
              strokeWidth="4"
            >
              <title>
                Mediana: {moneda(mediana)}
              </title>
            </line>

            {/* ETIQUETAS DE CUARTILES */}

            {[
              {
                nombre: "Q1",
                valor: q1,
                altura: 85,
              },
              {
                nombre: "Mediana",
                valor: mediana,
                altura: 28,
              },
              {
                nombre: "Q3",
                valor: q3,
                altura: 45,
              },
            ].map((item) => (
              <g key={item.nombre}>
                <line
                  x1={posicion(item.valor)}
                  y1={item.altura + 5}
                  x2={posicion(item.valor)}
                  y2="97"
                  stroke="#94a3b8"
                  strokeDasharray="3 3"
                />

                <text
                  x={posicion(item.valor)}
                  y={item.altura}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="600"
                  fill="#4338ca"
                >
                  {item.nombre}
                </text>
              </g>
            ))}

            {/* VALORES ATÍPICOS */}

            {atipicos.map((valor, indice) => (
              <g key={`${valor}-${indice}`}>
                <circle
                  cx={posicion(valor)}
                  cy="140"
                  r="7"
                  fill="#ea8b25"
                  stroke="#ffffff"
                  strokeWidth="2"
                >
                  <title>
                    Valor atípico: {moneda(valor)}
                  </title>
                </circle>

                {atipicos.length === 1 && (
                  <text
                    x={posicion(valor)}
                    y="118"
                    textAnchor="middle"
                    fontSize="12"
                    fontWeight="700"
                    fill="#b45309"
                  >
                    {moneda(valor)}
                  </text>
                )}
              </g>
            ))}

            {/* UNIDAD DE MEDIDA */}

            <text
              x="450"
              y="280"
              textAnchor="middle"
              fontSize="13"
              fill="#64748b"
            >
              Importe de pedidos (ARS)
            </text>

          </svg>
        </div>

        {/* REFERENCIAS */}

        <div className="analytics-boxplot__legend">

          <span>
            <i className="analytics-boxplot__symbol--box" />
            Intervalo central
          </span>

          <span>
            <i className="analytics-boxplot__symbol--median" />
            Mediana
          </span>

          <span>
            <i className="analytics-boxplot__symbol--whisker" />
            Bigotes
          </span>

          <span>
            <i className="analytics-boxplot__symbol--limit" />
            Límites de Tukey visibles
          </span>

          <span>
            <i className="analytics-boxplot__symbol--outlier" />
            Valor atípico
          </span>

        </div>

      </div>

      {/* =========================
          CUARTILES
      ========================= */}

      <div className="analytics-block-heading">
        <h4>Medidas de posición y dispersión</h4>

        <p>
          Identificamos cómo se distribuyen los importes
          registrados.
        </p>
      </div>

      <div className="analytics-economic__grid">

        {indicadores.map((item) => (
          <div
            className="analytics-metric"
            key={item.nombre}
          >
            <span>{item.nombre}</span>

            <strong>{moneda(item.valor)}</strong>

            <small>{item.descripcion}</small>
          </div>
        ))}

      </div>

      {/* =========================
          INTERPRETACIÓN DEL GRÁFICO
      ========================= */}

      <div className="analytics-insight">
        <span>LECTURA DEL BOXPLOT</span>

        <h4>¿Cómo interpretamos el gráfico?</h4>

        <p>
          La caja representa el intervalo comprendido
          entre <strong>{moneda(q1)}</strong> y{" "}
          <strong>{moneda(q3)}</strong>, que delimita
          aproximadamente el 50% central de la
          distribución.
        </p>

        <p>
          La línea interior representa la mediana,
          cuyo valor es{" "}
          <strong>{moneda(mediana)}</strong>.
        </p>

        <p>
          Los bigotes se extienden desde{" "}
          <strong>{moneda(bigote_inferior)}</strong>{" "}
          hasta{" "}
          <strong>{moneda(bigote_superior)}</strong>,
          correspondientes a los valores extremos
          que no se clasifican como atípicos.
        </p>

        <p>
          Los puntos naranjas representan observaciones
          que se encuentran fuera de los límites
          establecidos mediante el criterio de Tukey.
        </p>
      </div>

      {/* =========================
          CRITERIO DE TUKEY
      ========================= */}

      <div className="analytics-boxplot__panel">

        <div className="analytics-study__header">
          <span className="analytics-study__eyebrow">
            FUNDAMENTO ESTADÍSTICO
          </span>

          <h3>Detección de valores atípicos</h3>

          <p>
            Aplicamos el criterio de Tukey para
            identificar importes que se alejan del
            comportamiento general de los pedidos.
          </p>
        </div>

        <div className="analytics-boxplot__calculation">
          <span>RANGO INTERCUARTÍLICO</span>

          <strong>RIC = Q3 − Q1</strong>

          <p>
            {moneda(q3)} − {moneda(q1)}
          </p>

          <b>{moneda(ric)}</b>
        </div>

        <div className="analytics-economic__grid">

          <div className="analytics-metric">
            <span>Límite inferior</span>

            <strong>{moneda(limiteInferior)}</strong>

            <small>
              Valores inferiores a este límite
              se clasifican como atípicos.
            </small>

            <div className="analytics-formula">
              LI = Q1 − 1,5 × RIC
            </div>

            <small>
              {moneda(q1)} − 1,5 × {moneda(ric)}
            </small>
          </div>

          <div className="analytics-metric">
            <span>Límite superior</span>

            <strong>{moneda(limiteSuperior)}</strong>

            <small>
              Valores superiores a este límite
              se clasifican como atípicos.
            </small>

            <div className="analytics-formula">
              LS = Q3 + 1,5 × RIC
            </div>

            <small>
              {moneda(q3)} + 1,5 × {moneda(ric)}
            </small>
          </div>

        </div>

        <p className="analytics-boxplot__note">
          Los límites son umbrales estadísticos.
          No deben confundirse con los extremos
          de los bigotes ni con restricciones
          comerciales de compra.
        </p>

      </div>

      {/* =========================
          OPERACIONES ATÍPICAS
      ========================= */}

      <div className="analytics-block-heading">
        <h4>Operaciones identificadas</h4>

        <p>
          Importes que requieren un análisis
          diferenciado.
        </p>
      </div>

      {atipicos.length > 0 ? (
        <div className="analytics-boxplot__outliers">

          {atipicos.map((valor, indice) => {
            const esSuperior = valor > limiteSuperior;

            const diferencia = esSuperior
              ? valor - limiteSuperior
              : limiteInferior - valor;

            return (
              <div
                className="analytics-boxplot__outlier"
                key={`${valor}-${indice}`}
              >
                <div className="analytics-boxplot__outlier-header">
                  <span>OBSERVACIÓN {indice + 1}</span>

                  <small>
                    {esSuperior
                      ? "Atípico superior"
                      : "Atípico inferior"}
                  </small>
                </div>

                <strong>{moneda(valor)}</strong>

                <p>
                  {esSuperior
                    ? "Supera el límite superior en "
                    : "Se encuentra por debajo del límite inferior en "}

                  <b>{moneda(diferencia)}</b>.
                </p>

                <small>
                  Puede corresponder a una compra
                  extraordinaria o a un registro
                  que requiere revisión.
                </small>
              </div>
            );
          })}

        </div>
      ) : (
        <div className="analytics-insight">
          <span>RESULTADO ESTADÍSTICO</span>

          <h4>No se detectaron valores atípicos</h4>

          <p>
            Todos los importes analizados se encuentran
            dentro de los límites establecidos mediante
            el criterio de Tukey.
          </p>
        </div>
      )}

      {/* =========================
          APLICACIÓN COMERCIAL
      ========================= */}

      <div className="analytics-boxplot__panel">

        <div className="analytics-study__header">
          <span className="analytics-study__eyebrow">
            INTELIGENCIA COMERCIAL
          </span>

          <h3>De los datos a las decisiones</h3>

          <p>
            Utilizamos la estadística para comprender
            el comportamiento económico de los pedidos.
          </p>
        </div>

        <div className="analytics-insights">

          <div className="analytics-insight">
            <span>FUNDAMENTO TEÓRICO</span>

            <h4>¿Qué estamos aplicando?</h4>

            <p>
              Estadística descriptiva sobre una variable
              cuantitativa monetaria mediante cuartiles,
              rango intercuartílico, diagrama de caja
              y criterio de Tukey.
            </p>
          </div>

          <div className="analytics-insight">
            <span>PROBLEMÁTICA</span>

            <h4>¿Qué problema abordamos?</h4>

            <p>
              Los pedidos extraordinarios pueden influir
              considerablemente sobre el promedio y
              dificultar la interpretación del
              comportamiento habitual de compra.
            </p>
          </div>

          <div className="analytics-insight">
            <span>RESULTADO ESTADÍSTICO</span>

            <h4>¿Qué descubrimos?</h4>

            <p>
              Se identificaron{" "}
              <strong>{atipicos.length}</strong>{" "}
              {atipicos.length === 1
                ? "observación atípica"
                : "observaciones atípicas"}
              , equivalentes al{" "}
              <strong>
                {porcentaje(porcentajeAtipicos)}
              </strong>{" "}
              de los pedidos analizados.
            </p>

            <p>
              La mediana proporciona una referencia
              menos sensible a los valores extremos.
            </p>
          </div>

          <div className="analytics-insight">
            <span>APLICACIÓN COMERCIAL</span>

            <h4>¿Qué decisiones podemos tomar?</h4>

            <p>
              Identificar posibles compras de gran
              volumen, revisar operaciones inusuales
              y evaluar estrategias comerciales
              diferenciadas según los importes.
            </p>

            <p>
              Un valor atípico no debe eliminarse
              automáticamente: primero debe analizarse
              su contexto.
            </p>
          </div>

        </div>

      </div>

      {/* =========================
          FUENTE Y ALCANCE
      ========================= */}

      <div className="analytics-study__footer">
        <strong>Fuente:</strong> base de datos
        PostgreSQL de MiniLoop.

        <br />

        <strong>Universo analizado:</strong>{" "}
        {cantidad} pedidos registrados.

        <br />

        <strong>Método:</strong> diagrama de caja
        y bigotes con criterio de Tukey.

        <br />

        <strong>Alcance:</strong> análisis descriptivo.
        La presencia de valores atípicos no demuestra
        fraude, errores de registro ni irregularidades
        comerciales.
      </div>

    </div>
  );
}