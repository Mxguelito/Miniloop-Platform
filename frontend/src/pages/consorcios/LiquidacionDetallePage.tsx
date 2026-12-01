import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import {
  obtenerDetalleLiquidacion,
} from "../../services/api";

import type {
  LiquidacionDetalle,
} from "../../services/api";

import PageContainer from "../../components/ui/PageContainer";
import PageHeader from "../../components/ui/PageHeader";
import Card from "../../components/ui/Card";
import LoadingState from "../../components/ui/LoadingState";
import StatusBadge from "../../components/ui/StatusBadge";


const MESES = [
  "",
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


function LiquidacionDetallePage() {

  const { id, liquidacionId } = useParams();

  const [liquidacion, setLiquidacion] =
    useState<LiquidacionDetalle | null>(null);

  const [cargando, setCargando] =
    useState(true);

  const [error, setError] =
    useState("");


  // =========================
  // CARGAR DETALLE
  // =========================

  useEffect(() => {

    let activo = true;

    const cargarDetalle = async () => {

      try {

        setCargando(true);
        setError("");
        setLiquidacion(null);

        const consorcioId = Number(id);

        const liquidacionNumero =
          Number(liquidacionId);

        if (
          !Number.isInteger(consorcioId) ||
          consorcioId <= 0 ||
          !Number.isInteger(liquidacionNumero) ||
          liquidacionNumero <= 0
        ) {

          setError("Liquidación inválida");

          return;
        }

        const data =
          await obtenerDetalleLiquidacion(
            consorcioId,
            liquidacionNumero
          );

        if (activo) {
          setLiquidacion(data);
        }

      } catch (err) {

        if (activo) {

          setError(
            err instanceof Error
              ? err.message
              : "No se pudo cargar la liquidación"
          );

        }

      } finally {

        if (activo) {
          setCargando(false);
        }

      }

    };

    cargarDetalle();

    return () => {
      activo = false;
    };

  }, [id, liquidacionId]);


  // =========================
  // CARGANDO
  // =========================

  if (cargando) {

    return (

      <PageContainer>

        <LoadingState
          message="Cargando liquidación..."
        />

      </PageContainer>

    );

  }


  // =========================
  // ERROR
  // =========================

  if (error || !liquidacion) {

    return (

      <PageContainer>

        <Link
          className="back-link"
          to={`/consorcios/${id}/liquidaciones`}
        >
          ← Volver a liquidaciones
        </Link>

        <div
          className="error-message"
          role="alert"
        >
          {error || "Liquidación no encontrada"}
        </div>

      </PageContainer>

    );

  }


  // =========================
  // TOTAL GENERAL
  // =========================

  const totalLiquidado =
    Number(liquidacion.total_gastos);


  // =========================
  // TOTALES VISIBLES
  // =========================

  const totalExpensas =
    liquidacion.expensas.reduce(
      (total, expensa) =>
        total + Number(expensa.monto),
      0
    );

  const totalCobrado =
    liquidacion.expensas
      .filter(
        (expensa) =>
          expensa.estado === "PAGADA"
      )
      .reduce(
        (total, expensa) =>
          total + Number(expensa.monto),
        0
      );

  const totalPendiente =
    totalExpensas - totalCobrado;


  // =========================
  // FORMATO MONETARIO
  // =========================

  const formatearMoneda = (
    monto: number
  ) => {

    return monto.toLocaleString(
      "es-AR",
      {
        style: "currency",
        currency: "ARS",
      }
    );

  };


  // =========================
  // VISTA
  // =========================

  return (

    <PageContainer>

      <section className="consortium-liquidation-detail-page">

        <Link
          className="back-link"
          to={`/consorcios/${id}/liquidaciones`}
        >
          ← Volver a liquidaciones
        </Link>


        <PageHeader
          title={
            `${MESES[liquidacion.mes]} ${liquidacion.anio}`
          }
          description={
            "Resumen de las expensas del período."
          }
        />


        {/* =========================
            RESUMEN ECONOMICO
        ========================= */}

        <div className="consortium-liquidation-summary-grid">

          <Card className="consortium-liquidation-summary-card">

            <span>
              Total liquidado del consorcio
            </span>

            <strong>
              {formatearMoneda(totalLiquidado)}
            </strong>

          </Card>


          <Card className="consortium-liquidation-summary-card">

            <span>
              Expensas consultadas
            </span>

            <strong>
              {formatearMoneda(totalExpensas)}
            </strong>

          </Card>


          <Card className="consortium-liquidation-summary-card">

            <span>
              Importe pagado
            </span>

            <strong>
              {formatearMoneda(totalCobrado)}
            </strong>

          </Card>


          <Card className="consortium-liquidation-summary-card">

            <span>
              Importe pendiente
            </span>

            <strong>
              {formatearMoneda(totalPendiente)}
            </strong>

          </Card>

        </div>


        {/* =========================
            ESTADO LIQUIDACION
        ========================= */}

        <Card className="consortium-liquidation-detail-summary">

          <div>

            <span>
              Estado de la liquidación
            </span>

          </div>

          <StatusBadge
            status={liquidacion.estado}
          />

        </Card>


        {/* =========================
            EXPENSAS
        ========================= */}

        <section className="consortium-liquidation-expenses">

          <h2>
            Expensas del período
          </h2>

          <p>
            Detalle de las expensas disponibles
            según tus permisos. Los importes
            pagados y pendientes corresponden
            a las expensas consultadas.
          </p>


          {liquidacion.expensas.length === 0 ? (

            <Card>

              <p>
                No hay expensas disponibles
                para consultar.
              </p>

            </Card>

          ) : (

            <div className="consortium-liquidation-expenses__list">

              {liquidacion.expensas.map(
                (expensa) => (

                  <Card
                    key={expensa.id}
                    className="consortium-expense-card"
                  >

                    <div>

                      <span>
                        Unidad
                      </span>

                      <h3>
                        {expensa.unidad_identificador}
                      </h3>

                    </div>


                    <div>

                      <span>
                        Expensa
                      </span>

                      <strong>
                        {formatearMoneda(
                          Number(expensa.monto)
                        )}
                      </strong>

                    </div>


                    <StatusBadge
                      status={expensa.estado}
                      label={
                        expensa.estado === "PENDIENTE"
                          ? "Pendiente de pago"
                          : undefined
                      }
                    />

                  </Card>

                )
              )}

            </div>

          )}

        </section>

      </section>

    </PageContainer>

  );

}


export default LiquidacionDetallePage;