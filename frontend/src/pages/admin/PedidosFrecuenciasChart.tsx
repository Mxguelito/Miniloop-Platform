
import type { PedidosFrecuencias } from "../../services/api";

interface Props {
  datos: PedidosFrecuencias;
}

export default function PedidosFrecuenciasChart({ datos }: Props) {
  if (datos.cantidad === 0 || datos.intervalos.length === 0) {
    return <p>No hay pedidos para analizar.</p>;
  }

  const maximo = Math.max(
    1,
    ...datos.intervalos.map(
      (item) => item.frecuencia_absoluta
    )
  );

  const numero = (valor: number) =>
    valor.toLocaleString("es-AR", {
      maximumFractionDigits: 2,
    });

  const porcentaje = (valor: number) =>
    `${(valor * 100).toLocaleString("es-AR", {
      maximumFractionDigits: 2,
    })}%`;

  return (
    <div>
      <div style={{ overflowX: "auto" }}>
        <table
          style={{
            width: "100%",
            borderCollapse: "collapse",
            textAlign: "left",
            marginBottom: "28px",
          }}
        >
          <thead>
            <tr>
              {[
                "Intervalo ($)",
                "Marca",
                "fi",
                "hi",
                "Fi",
                "Hi",
              ].map((titulo) => (
                <th
                  key={titulo}
                  style={{
                    padding: "12px 10px",
                    borderBottom: "2px solid #e2e8f0",
                    whiteSpace: "nowrap",
                  }}
                >
                  {titulo}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {datos.intervalos.map((item, index) => (
              <tr key={index}>
                <td
                  style={{
                    padding: "12px 10px",
                    borderBottom: "1px solid #e2e8f0",
                    whiteSpace: "nowrap",
                  }}
                >
                  {numero(item.limite_inferior)}
                  {" – "}
                  {numero(item.limite_superior)}
                </td>

                <td style={{ padding: "12px 10px" }}>
                  {numero(item.marca_clase)}
                </td>

                <td style={{ padding: "12px 10px" }}>
                  {item.frecuencia_absoluta}
                </td>

                <td style={{ padding: "12px 10px" }}>
                  {porcentaje(item.frecuencia_relativa)}
                </td>

                <td style={{ padding: "12px 10px" }}>
                  {item.frecuencia_acumulada}
                </td>

                <td style={{ padding: "12px 10px" }}>
                  {porcentaje(
                    item.frecuencia_relativa_acumulada
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h3 style={{ marginBottom: "20px" }}>
        Histograma de importes
      </h3>

      <div
        style={{
          display: "flex",
          alignItems: "flex-end",
          height: "230px",
          gap: "0",
          borderBottom: "2px solid #cbd5e1",
          paddingTop: "24px",
        }}
      >
        {datos.intervalos.map((item, index) => {
          const altura =
            (item.frecuencia_absoluta / maximo) * 100;

          return (
            <div
              key={index}
              style={{
                flex: 1,
                height: "100%",
                display: "flex",
                flexDirection: "column",
                justifyContent: "flex-end",
                alignItems: "center",
                minWidth: 0,
              }}
            >
              <span
                style={{
                  marginBottom: "6px",
                  fontSize: "13px",
                  fontWeight: 600,
                }}
              >
                {item.frecuencia_absoluta}
              </span>

              <div
                title={`${numero(
                  item.limite_inferior
                )} - ${numero(
                  item.limite_superior
                )}: ${item.frecuencia_absoluta} pedidos`}
                style={{
                  height: `${altura}%`,
                  width: "100%",
                  background: "#5b4cf0",
                  border: "1px solid white",
                  borderRadius: "4px 4px 0 0",
                  boxSizing: "border-box",
                }}
              />
            </div>
          );
        })}
      </div>

      <div
        style={{
          display: "flex",
          marginTop: "10px",
          gap: "0",
        }}
      >
        {datos.intervalos.map((item, index) => (
          <div
            key={index}
            style={{
              flex: 1,
              textAlign: "center",
              fontSize: "11px",
              color: "#64748b",
              minWidth: 0,
            }}
          >
            {numero(item.limite_inferior)}
          </div>
        ))}
      </div>

      <p className="admin-chart__footer">
        {datos.cantidad} pedidos ·{" "}
        {datos.numero_intervalos} intervalos ·
        Amplitud: ${numero(datos.amplitud ?? 0)}
      </p>
    </div>
  );
}
