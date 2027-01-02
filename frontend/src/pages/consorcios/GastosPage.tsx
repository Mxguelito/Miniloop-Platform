import BrandMark from "../../components/branding/BrandMark";

import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import {
  ArrowLeft,
  ArrowUpRight,
  Wallet,
  ReceiptText,
  CalendarDays,
  FileCheck2,
  FileQuestion,
  Upload,
  Download,
  ShieldCheck,
  Layers,
  LoaderCircle,
} from "lucide-react";

import {
  listarGastos,
  obtenerConsorcio,
  adjuntarComprobanteGasto,
  descargarComprobanteGasto,
} from "../../services/api";

import type { Gasto } from "../../services/api";

import PageContainer from "../../components/ui/PageContainer";
import LoadingState from "../../components/ui/LoadingState";

function formatearMonto(monto: number | string) {
  return Number(monto).toLocaleString("es-AR", {
    style: "currency",
    currency: "ARS",
  });
}

function formatearFecha(fecha: string) {
  return new Date(
    `${fecha}T00:00:00`
  ).toLocaleDateString("es-AR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function GastosPage() {

  const { id } = useParams();

  const [gastos, setGastos] = useState<Gasto[]>([]);

  const [esAdministrador, setEsAdministrador] =
    useState(false);

  const [cargando, setCargando] = useState(true);

  const [error, setError] = useState("");

  const [errorComprobante, setErrorComprobante] =
    useState("");

  const [mensaje, setMensaje] = useState("");

  const [procesando, setProcesando] =
    useState<number | null>(null);

  // =========================
  // CARGAR GASTOS
  // =========================

  useEffect(() => {

    let activo = true;

    const cargarGastos = async () => {

      try {

        setCargando(true);
        setError("");
        setErrorComprobante("");
        setMensaje("");
        setGastos([]);
        setEsAdministrador(false);

        const consorcioId = Number(id);

        if (!consorcioId) {
          throw new Error("Consorcio inválido");
        }

        const [data, consorcio] =
          await Promise.all([
            listarGastos(consorcioId),
            obtenerConsorcio(consorcioId),
          ]);

        if (activo) {

          setGastos(data);

          setEsAdministrador(
            consorcio.rol === "ADMINISTRADOR"
          );

        }

      } catch (err) {

        if (activo) {

          setError(
            err instanceof Error
              ? err.message
              : "No pudimos cargar los gastos"
          );

        }

      } finally {

        if (activo) {
          setCargando(false);
        }

      }

    };

    cargarGastos();

    return () => {
      activo = false;
    };

  }, [id]);

  // =========================
  // ADJUNTAR COMPROBANTE
  // =========================

  const adjuntarComprobante = async (
    gastoId: number,
    archivo: File
  ) => {

    if (!esAdministrador || procesando !== null) {
      return;
    }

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

    if (archivo.size === 0) {

      setErrorComprobante(
        "El archivo está vacío"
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

    if (procesando !== null) {
      return;
    }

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
  // INDICADORES
  // =========================

  const totalGastos = gastos.reduce(
    (total, gasto) =>
      total + Number(gasto.monto),
    0
  );

  const cantidadComprobantes = gastos.filter(
    (gasto) => gasto.tiene_comprobante
  ).length;

  const gastosOrdenados = [...gastos].sort(
    (a, b) =>
      b.fecha.localeCompare(a.fecha) ||
      b.id - a.id
  );

  // =========================
  // VISTA
  // =========================

  return (

    <PageContainer>

      <section className="finance-hub expense-hub">

        {/* NAVEGACIÓN */}

        <nav className="finance-hub__nav">

          <Link
            className="finance-hub__back"
            to={`/consorcios/${id}`}
          >

            <ArrowLeft size={18} />

            Mi consorcio

          </Link>

          <span className="finance-hub__brand"><BrandMark /></span>

        </nav>

        {/* ENCABEZADO */}

        <header className="finance-hub__header">

          <div className="finance-hub__header-icon expense-hub__header-icon">

            <ReceiptText size={28} />

          </div>

          <div>

            <h1>Gastos</h1>

            <p>
              Conocé cómo se utilizan los fondos
              de tu comunidad.
            </p>

          </div>

        </header>

        {/* MENSAJES */}

        {error && (

          <div
            className="finance-hub__error"
            role="alert"
          >
            {error}
          </div>

        )}

        {errorComprobante && (

          <div
            className="finance-hub__error"
            role="alert"
          >
            {errorComprobante}
          </div>

        )}

        {mensaje && (

          <div
            className="expense-hub__success"
            role="status"
          >

            <FileCheck2 size={20} />

            {mensaje}

          </div>

        )}

        {cargando && (

          <LoadingState
            message="Cargando gastos..."
          />

        )}

        {!cargando && !error && (

          <>

            {/* TOTAL REGISTRADO */}

            <article className="expense-hub__balance">

              <div className="expense-hub__balance-content">

                <span>
                  Total de gastos registrados
                </span>

                <strong>
                  {formatearMonto(totalGastos)}
                </strong>

                <small>
                  Egresos acumulados del consorcio
                </small>

              </div>

              <div className="expense-hub__balance-icon">

                <Wallet size={34} />

              </div>

            </article>

            {/* INDICADORES */}

            <div className="expense-hub__stats">

              <article className="expense-hub__stat">

                <div className="expense-hub__stat-icon">

                  <Layers size={21} />

                </div>

                <div>

                  <span>Gastos registrados</span>

                  <strong>{gastos.length}</strong>

                </div>

              </article>

              <article className="expense-hub__stat">

                <div className="expense-hub__stat-icon expense-hub__stat-icon--green">

                  <FileCheck2 size={21} />

                </div>

                <div>

                  <span>Comprobantes adjuntos</span>

                  <strong>

                    {cantidadComprobantes}

                    <small>
                      {" "}de {gastos.length}
                    </small>

                  </strong>

                </div>

              </article>

            </div>

            {/* HISTORIAL */}

            <div className="expense-hub__list-header">

              <div>

                <h2>Historial de gastos</h2>

                <p>
                  Detalle de los egresos y sus comprobantes.
                </p>

              </div>

              <span className="expense-hub__count">

                <Layers size={15} />

                {gastos.length}{" "}

                {gastos.length === 1
                  ? "movimiento"
                  : "movimientos"}

              </span>

            </div>

            {/* ESTADO VACÍO */}

            {gastos.length === 0 && (

              <article className="expense-hub__empty">

                <div className="expense-hub__movement-icon">

                  <ReceiptText size={25} />

                </div>

                <h3>Todavía no hay gastos</h3>

                <p>
                  Los gastos registrados aparecerán
                  en esta sección.
                </p>

              </article>

            )}

            {/* LISTADO */}

            <div className="expense-hub__list">

              {gastosOrdenados.map((gasto) => (

                <article
                  key={gasto.id}
                  className="expense-hub__card"
                >

                  <div className="expense-hub__movement">

                    <div className="expense-hub__movement-icon">

                      <ReceiptText size={23} />

                    </div>

                    <div className="expense-hub__movement-info">

                      <h3>{gasto.concepto}</h3>

                      <span>

                        <CalendarDays size={14} />

                        {formatearFecha(gasto.fecha)}

                      </span>

                    </div>

                    <strong className="expense-hub__amount">

                      <ArrowUpRight size={16} />

                      {formatearMonto(gasto.monto)}

                    </strong>

                  </div>

                  {/* COMPROBANTE */}

                  <div className="expense-hub__receipt">

                    {gasto.tiene_comprobante ? (

                      <>

                        <span className="expense-hub__receipt-status expense-hub__receipt-status--available">

                          <FileCheck2 size={18} />

                          Comprobante disponible

                        </span>

                        <button
                          type="button"
                          className="expense-hub__action expense-hub__action--download"
                          disabled={procesando !== null}
                          onClick={() =>
                            void descargarComprobante(gasto.id)
                          }
                        >

                          {procesando === gasto.id ? (

                            <LoaderCircle
                              size={17}
                              className="expense-hub__spinner"
                            />

                          ) : (

                            <Download size={17} />

                          )}

                          {procesando === gasto.id
                            ? "Descargando..."
                            : "Descargar comprobante"}

                        </button>

                      </>

                    ) : (

                      <>

                        <span className="expense-hub__receipt-status">

                          <FileQuestion size={18} />

                          Sin comprobante adjunto

                        </span>

                        {esAdministrador && (

                          <div className="expense-hub__upload-area">

                            <label className="expense-hub__action expense-hub__action--upload">

                              {procesando === gasto.id ? (

                                <LoaderCircle
                                  size={17}
                                  className="expense-hub__spinner"
                                />

                              ) : (

                                <Upload size={17} />

                              )}

                              <span>

                                {procesando === gasto.id
                                  ? "Adjuntando..."
                                  : "Adjuntar comprobante"}

                              </span>

                              <input
                                type="file"
                                accept=".pdf,.jpg,.jpeg,.png"
                                disabled={procesando !== null}
                                aria-label={`Adjuntar comprobante de ${gasto.concepto}`}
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

                            <small>
                              PDF, JPG o PNG · Máximo 5 MB
                            </small>

                          </div>

                        )}

                      </>

                    )}

                  </div>

                </article>

              ))}

            </div>

            {/* TRANSPARENCIA */}

            <footer className="finance-hub__footer">

              <ShieldCheck size={22} />

              <div>

                <strong>
                  Transparencia en cada gasto
                </strong>

                <p>

                  {esAdministrador
                    ? "Adjuntá comprobantes para respaldar los gastos. Recordá que serán visibles para los miembros del consorcio."
                    : "Consultá los gastos de tu comunidad y descargá los comprobantes disponibles."}

                </p>

              </div>

            </footer>

          </>

        )}

      </section>

    </PageContainer>

  );

}

export default GastosPage;
