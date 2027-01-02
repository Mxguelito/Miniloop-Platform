import BrandMark from "../../components/branding/BrandMark";

import { useState } from "react";

import {
  Link,
  useNavigate,
  useParams,
} from "react-router-dom";

import {
  ArrowLeft,
  FilePlus2,
  CalendarDays,
  FileText,
  Sparkles,
  CheckCircle2,
  ShieldCheck,
  LoaderCircle,
  X,
} from "lucide-react";

import {
  generarLiquidacion,
} from "../../services/api";

import PageContainer from "../../components/ui/PageContainer";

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

function GenerarLiquidacionPage() {

  const { id } = useParams();

  const navigate = useNavigate();

  const fechaActual = new Date();

  const [mes, setMes] = useState(
    String(fechaActual.getMonth() + 1)
  );

  const [anio, setAnio] = useState(
    String(fechaActual.getFullYear())
  );

  const [generando, setGenerando] =
    useState(false);

  const [error, setError] =
    useState("");

  // =========================
  // VALIDACIÓN DEL PERÍODO
  // =========================

  const mesNumero = Number(mes);

  const anioNumero = Number(anio);

  const periodoValido =
    Number.isInteger(mesNumero) &&
    mesNumero >= 1 &&
    mesNumero <= 12 &&
    Number.isInteger(anioNumero) &&
    anioNumero >= 2000 &&
    anioNumero <= 2100;

  // =========================
  // GENERAR LIQUIDACIÓN
  // =========================

  const generar = async () => {

    if (generando) {
      return;
    }

    try {

      setError("");

      const consorcioId = Number(id);

      if (!consorcioId) {

        setError("Consorcio inválido.");
        return;

      }

      if (!periodoValido) {

        setError(
          "Seleccioná un período válido."
        );

        return;

      }

      setGenerando(true);

      const liquidacion =
        await generarLiquidacion(
          consorcioId,
          {
            mes: mesNumero,
            anio: anioNumero,
          }
        );

      navigate(
        `/consorcios/${consorcioId}`,
        {
          state: {
            mensaje:
              `Liquidación ${liquidacion.mes}/${liquidacion.anio} generada correctamente`,
          },
        }
      );

    } catch (err) {

      setError(
        err instanceof Error
          ? err.message
          : "No pudimos generar la liquidación."
      );

    } finally {

      setGenerando(false);

    }

  };

  // =========================
  // VISTA
  // =========================

  return (

    <PageContainer>

      <section className="finance-hub liquidation-create-hub">

        {/* NAVEGACIÓN */}

        <nav className="finance-hub__nav">

          <Link
            className="finance-hub__back"
            to={`/consorcios/${id}`}
            aria-disabled={generando}
            onClick={(event) => {

              if (generando) {
                event.preventDefault();
              }

            }}
          >

            <ArrowLeft size={18} />

            Mi consorcio

          </Link>

          <span className="finance-hub__brand"><BrandMark /></span>

        </nav>

        {/* ENCABEZADO */}

        <header className="finance-hub__header">

          <div className="finance-hub__header-icon expenses-hub__header-icon">

            <FilePlus2 size={28} />

          </div>

          <div>

            <h1>Generar liquidación</h1>

            <p>
              Organizá las expensas de tu comunidad.
            </p>

          </div>

        </header>

        {/* FORMULARIO */}

        <form
          className="expenses-hub__period liquidation-create-hub__form"
          onSubmit={(event) => {

            event.preventDefault();

            void generar();

          }}
        >

          {/* PERÍODO */}

          <div className="expenses-hub__section-heading">

            <div className="expenses-hub__icon">

              <CalendarDays size={23} />

            </div>

            <div>

              <h2>Período de liquidación</h2>

              <p>
                Seleccioná el mes y año correspondiente.
              </p>

            </div>

          </div>

          <div className="expenses-hub__period-fields">

            <label>

              <span>Mes</span>

              <select
                value={mes}
                disabled={generando}
                onChange={(event) => {

                  setMes(event.target.value);
                  setError("");

                }}
              >

                {MESES.slice(1).map(
                  (nombre, index) => (

                    <option
                      key={nombre}
                      value={index + 1}
                    >

                      {nombre}

                    </option>

                  )
                )}

              </select>

            </label>

            <label>

              <span>Año</span>

              <input
                type="number"
                min="2000"
                max="2100"
                step="1"
                required
                value={anio}
                disabled={generando}
                onChange={(event) => {

                  setAnio(event.target.value);
                  setError("");

                }}
              />

            </label>

          </div>

          {/* INFORMACIÓN */}

          <div className="liquidation-create-hub__info">

            <div className="liquidation-create-hub__info-heading">

              <Sparkles size={21} />

              <h3>AURALOVI lo hace por vos</h3>

            </div>

            <ul>

              <li>

                <CheckCircle2 size={17} />

                <span>
                  Agrupa las expensas del período.
                </span>

              </li>

              <li>

                <CheckCircle2 size={17} />

                <span>
                  Calcula el importe total de la liquidación.
                </span>

              </li>

              <li>

                <CheckCircle2 size={17} />

                <span>
                  Registra la liquidación para su posterior consulta.
                </span>

              </li>

            </ul>

          </div>

          {/* PERÍODO SELECCIONADO */}

          <div className="liquidation-create-hub__preview">

            <div className="expenses-hub__icon">

              <FileText size={23} />

            </div>

            <div>

              <span>
                Liquidación seleccionada
              </span>

              <strong>

                {periodoValido
                  ? `${MESES[mesNumero]} ${anio}`
                  : "Seleccioná un período válido"}

              </strong>

            </div>

          </div>

          {/* ERRORES */}

          {error && (

            <div
              className="expenses-hub__error"
              role="alert"
            >

              {error}

            </div>

          )}

          {/* ACCIONES */}

          <div className="liquidation-create-hub__actions">

            <button
              type="button"
              className="liquidation-create-hub__cancel"
              disabled={generando}
              onClick={() =>
                navigate(`/consorcios/${id}`)
              }
            >

              <X size={17} />

              Cancelar

            </button>

            <button
              type="submit"
              className="units-hub__submit"
              disabled={
                generando || !periodoValido
              }
            >

              {generando ? (

                <LoaderCircle
                  size={19}
                  className="units-hub__spinner"
                />

              ) : (

                <FilePlus2 size={19} />

              )}

              {generando
                ? "Generando..."
                : "Generar liquidación"}

            </button>

          </div>

        </form>

        {/* FOOTER */}

        <footer className="finance-hub__footer">

          <ShieldCheck size={22} />

          <div>

            <strong>
              Administración transparente
            </strong>

            <p>
              Información organizada para
              tu comunidad.
            </p>

          </div>

        </footer>

      </section>

    </PageContainer>

  );

}

export default GenerarLiquidacionPage;
