import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import {
  listarGastos,
  obtenerConsorcio,
  adjuntarComprobanteGasto,
  descargarComprobanteGasto,
} from "../../services/api";

import type {
  Gasto,
} from "../../services/api";

import PageContainer from "../../components/ui/PageContainer";
import PageHeader from "../../components/ui/PageHeader";
import Card from "../../components/ui/Card";
import LoadingState from "../../components/ui/LoadingState";
import EmptyState from "../../components/ui/EmptyState";


function GastosPage() {

  const { id } = useParams();

  const [gastos, setGastos] =
    useState<Gasto[]>([]);

  const [esAdministrador, setEsAdministrador] =
    useState(false);

  const [cargando, setCargando] =
    useState(true);

  const [error, setError] =
    useState("");

  const [errorComprobante, setErrorComprobante] =
    useState("");

  const [mensaje, setMensaje] =
    useState("");

  const [procesando, setProcesando] =
    useState<number | null>(null);


  // =========================
  // CARGAR GASTOS
  // =========================

  useEffect(() => {

    const cargarGastos = async () => {

      try {

        setCargando(true);
        setError("");
        setErrorComprobante("");
        setMensaje("");
        setEsAdministrador(false);

        const consorcioId = Number(id);

        if (!consorcioId) {
          setError("Consorcio inválido");
          return;
        }

        const [data, consorcio] =
          await Promise.all([
            listarGastos(consorcioId),
            obtenerConsorcio(consorcioId),
          ]);

        setGastos(data);

        setEsAdministrador(
          consorcio.rol === "ADMINISTRADOR"
        );

      } catch (err) {

        setError(
          err instanceof Error
            ? err.message
            : "No pudimos cargar los gastos"
        );

      } finally {

        setCargando(false);

      }
    };

    cargarGastos();

  }, [id]);


  // =========================
  // ADJUNTAR COMPROBANTE
  // =========================

  const adjuntarComprobante = async (
    gastoId: number,
    archivo: File
  ) => {

    setErrorComprobante("");
    setMensaje("");

    const tiposPermitidos = [
      "application/pdf",
      "image/jpeg",
      "image/png",
    ];

    if (!tiposPermitidos.includes(archivo.type)) {

      setErrorComprobante(
        "Solo se permiten archivos PDF, JPG y PNG"
      );

      return;
    }

    if (archivo.size > 5 * 1024 * 1024) {

      setErrorComprobante(
        "El archivo no puede superar los 5 MB"
      );

      return;
    }

    try {

      setProcesando(gastoId);

      await adjuntarComprobanteGasto(
        Number(id),
        gastoId,
        archivo
      );

      setGastos((anteriores) =>
        anteriores.map((gasto) =>
          gasto.id === gastoId
            ? {
                ...gasto,
                tiene_comprobante: true,
              }
            : gasto
        )
      );

      setMensaje(
        "Comprobante adjuntado correctamente"
      );

    } catch (err) {

      setErrorComprobante(
        err instanceof Error
          ? err.message
          : "No pudimos adjuntar el comprobante"
      );

    } finally {

      setProcesando(null);

    }
  };


  // =========================
  // DESCARGAR COMPROBANTE
  // =========================

  const descargarComprobante = async (
    gastoId: number
  ) => {

    try {

      setProcesando(gastoId);
      setErrorComprobante("");
      setMensaje("");

      await descargarComprobanteGasto(
        Number(id),
        gastoId
      );

    } catch (err) {

      setErrorComprobante(
        err instanceof Error
          ? err.message
          : "No pudimos descargar el comprobante"
      );

    } finally {

      setProcesando(null);

    }
  };


  // =========================
  // FORMATO MONETARIO
  // =========================

  const formatearMonto = (monto: number) =>
    new Intl.NumberFormat("es-AR", {
      style: "currency",
      currency: "ARS",
    }).format(Number(monto));


  // =========================
  // TOTAL
  // =========================

  const totalGastos = gastos.reduce(
    (total, gasto) =>
      total + Number(gasto.monto),
    0
  );


  // =========================
  // CARGANDO
  // =========================

  if (cargando) {

    return (
      <PageContainer>

        <LoadingState
          message="Cargando gastos..."
        />

      </PageContainer>
    );
  }


  // =========================
  // VISTA
  // =========================

  return (

    <PageContainer>

      <section className="consortium-expenses-page">

        <Link
          className="back-link"
          to={`/consorcios/${id}`}
        >
          ← Volver al consorcio
        </Link>

        <PageHeader
          title="Gastos"
          description={
            "Consultá los gastos registrados y sus comprobantes."
          }
        />

        {error && (
          <div className="error-message">
            {error}
          </div>
        )}

        {errorComprobante && (
          <div
            className="error-message"
            role="alert"
          >
            {errorComprobante}
          </div>
        )}

        {mensaje && (
          <div
            className="expense-receipt-success"
            role="status"
          >
            {mensaje}
          </div>
        )}

        {!error && gastos.length === 0 ? (

          <EmptyState
            title="Todavía no hay gastos"
            description={
              "No se registraron gastos en este consorcio."
            }
          />

        ) : !error && (

          <>

            <Card className="consortium-expenses-summary">

              <span>
                Total registrado
              </span>

              <strong>
                {formatearMonto(totalGastos)}
              </strong>

            </Card>

            <div className="consortium-expenses-list">

              {gastos.map((gasto) => (

                <Card
                  key={gasto.id}
                  className="consortium-expense-card consortium-expense-card--receipt"
                >

                  <div className="expense-receipt-header">

                    <div>

                      <h3>
                        {gasto.concepto}
                      </h3>

                      <p>
                        {new Date(
                          `${gasto.fecha}T00:00:00`
                        ).toLocaleDateString("es-AR")}
                      </p>

                    </div>

                    <strong>
                      {formatearMonto(gasto.monto)}
                    </strong>

                  </div>


                  {/* =========================
                      COMPROBANTE
                  ========================= */}

                  <div className="expense-receipt">

                    {gasto.tiene_comprobante ? (

                      <>

                        <span className="expense-receipt-status expense-receipt-status--available">

                          Comprobante disponible

                        </span>

                        <button
                          type="button"
                          className="ui-button ui-button--secondary"
                          disabled={procesando !== null}
                          onClick={() =>
                            descargarComprobante(gasto.id)
                          }
                        >

                          {procesando === gasto.id
                            ? "Descargando..."
                            : "Descargar comprobante"}

                        </button>

                      </>

                    ) : (

                      <>

                        <span className="expense-receipt-status">

                          Sin comprobante adjunto

                        </span>

                        {esAdministrador && (

                          <>

                            <label className="expense-receipt-upload">

                              <span>
                                {procesando === gasto.id
                                  ? "Adjuntando..."
                                  : "Adjuntar comprobante"}
                              </span>

                              <input
                                type="file"
                                accept=".pdf,.jpg,.jpeg,.png"
                                disabled={procesando !== null}
                                onChange={(event) => {

                                  const archivo =
                                    event.target.files?.[0];

                                  event.target.value = "";

                                  if (archivo) {

                                    void adjuntarComprobante(
                                      gasto.id,
                                      archivo
                                    );

                                  }
                                }}
                              />

                            </label>

                            <small className="expense-receipt-help">

                              PDF, JPG o PNG · Máximo 5 MB

                            </small>

                          </>

                        )}

                      </>

                    )}

                  </div>

                </Card>

              ))}

            </div>

          </>

        )}

      </section>

    </PageContainer>

  );
}


export default GastosPage;