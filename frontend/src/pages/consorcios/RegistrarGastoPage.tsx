import BrandMark from "../../components/branding/BrandMark";

import { useState } from "react";
import {
  Link,
  useNavigate,
  useParams,
} from "react-router-dom";

import {
  ArrowLeft,
  CircleMinus,
  TrendingDown,
  ShieldCheck,
  Check,
  AlertCircle,
  Receipt,
} from "lucide-react";

import { crearGasto } from "../../services/api";

import PageContainer from "../../components/ui/PageContainer";

function RegistrarGastoPage() {

  const { id } = useParams();
  const navigate = useNavigate();

  const [concepto, setConcepto] = useState("");
  const [monto, setMonto] = useState("");
  const [fecha, setFecha] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  // =========================
  // REGISTRAR GASTO
  // =========================

  const registrarGasto = async () => {

    if (guardando) return;

    try {

      setError("");

      const consorcioId = Number(id);
      const montoNumero = Number(monto);

      if (
        !Number.isInteger(consorcioId) ||
        consorcioId <= 0
      ) {
        setError("Consorcio inválido.");
        return;
      }

      if (!concepto.trim() || !monto || !fecha) {
        setError("Completá todos los campos.");
        return;
      }

      if (
        !Number.isFinite(montoNumero) ||
        montoNumero <= 0
      ) {
        setError("Ingresá un monto válido.");
        return;
      }

      setGuardando(true);

      await crearGasto(consorcioId, {
        concepto: concepto.trim(),
        monto: montoNumero,
        fecha,
      });

      navigate(`/consorcios/${consorcioId}`);

    } catch (err) {

      setError(
        err instanceof Error
          ? err.message
          : "No se pudo registrar el gasto."
      );

    } finally {

      setGuardando(false);

    }

  };

  // =========================
  // VISTA
  // =========================

  return (

    <PageContainer>

      <section className="finance-hub movement-create-hub movement-create-hub--expense">

        {/* NAVEGACIÓN */}

        <nav className="finance-hub__nav">

          <Link
            className="finance-hub__back"
            to={`/consorcios/${id}`}
          >

            <ArrowLeft size={18} />

            Volver al consorcio

          </Link>

          <span className="finance-hub__brand"><BrandMark /></span>

        </nav>

        {/* ENCABEZADO */}

        <header className="finance-hub__header">

          <div className="finance-hub__header-icon movement-create-hub__header-icon">

            <CircleMinus size={28} />

          </div>

          <div>

            <span className="movement-create-hub__eyebrow">

              ADMINISTRACIÓN ECONÓMICA

            </span>

            <h1>Registrar gasto</h1>

            <p>
              Registrá los egresos de tu comunidad.
            </p>

          </div>

        </header>

        {/* ERROR */}

        {error && (

          <div
            className="movement-create-hub__error"
            role="alert"
          >

            <AlertCircle size={20} />

            <span>{error}</span>

          </div>

        )}

        {/* FORMULARIO */}

        <form
          className="movement-create-hub__form"
          onSubmit={(e) => {
            e.preventDefault();
            void registrarGasto();
          }}
        >

          <div className="movement-create-hub__form-heading">

            <div className="movement-create-hub__form-icon">

              <Receipt size={23} />

            </div>

            <div>

              <h2>Datos del gasto</h2>

              <p>
                Completá la información del movimiento.
              </p>

            </div>

          </div>

          {/* CONCEPTO */}

          <div className="movement-create-hub__field">

            <label htmlFor="concepto-gasto">
              Concepto
            </label>

            <input
              id="concepto-gasto"
              type="text"
              placeholder="Ej: Mantenimiento de iluminación"
              value={concepto}
              onChange={(e) =>
                setConcepto(e.target.value)
              }
              maxLength={150}
              disabled={guardando}
              required
            />

          </div>

          {/* IMPORTE Y FECHA */}

          <div className="movement-create-hub__grid">

            <div className="movement-create-hub__field">

              <label htmlFor="monto-gasto">
                Importe
              </label>

              <div className="movement-create-hub__money-input">

                <span>$</span>

                <input
                  id="monto-gasto"
                  type="number"
                  placeholder="0,00"
                  min="0.01"
                  step="0.01"
                  inputMode="decimal"
                  value={monto}
                  onChange={(e) =>
                    setMonto(e.target.value)
                  }
                  disabled={guardando}
                  required
                />

              </div>

            </div>

            <div className="movement-create-hub__field">

              <label htmlFor="fecha-gasto">
                Fecha
              </label>

              <input
                id="fecha-gasto"
                type="date"
                value={fecha}
                onChange={(e) =>
                  setFecha(e.target.value)
                }
                disabled={guardando}
                required
              />

            </div>

          </div>

          {/* IMPACTO ECONÓMICO */}

          <div className="movement-create-hub__impact">

            <TrendingDown size={25} />

            <div>

              <strong>
                Impacto económico
              </strong>

              <p>
                El gasto disminuirá el saldo
                disponible del consorcio.
              </p>

            </div>

          </div>

          {/* ACCIONES */}

          <div className="movement-create-hub__actions">

            <button
              type="button"
              className="movement-create-hub__cancel"
              disabled={guardando}
              onClick={() =>
                navigate(`/consorcios/${id}`)
              }
            >

              Cancelar

            </button>

            <button
              type="submit"
              className="movement-create-hub__submit"
              disabled={guardando}
            >

              <Check size={19} />

              {guardando
                ? "Registrando..."
                : "Registrar gasto"}

            </button>

          </div>

        </form>

        {/* FOOTER */}

        <footer className="finance-hub__footer">

          <ShieldCheck size={22} />

          <div>

            <strong>
              Transparencia económica
            </strong>

            <p>
              Podrás adjuntar el comprobante
              desde la sección Gastos.
            </p>

          </div>

        </footer>

      </section>

    </PageContainer>

  );

}

export default RegistrarGastoPage;
