import BrandMark from "../../components/branding/BrandMark";

import { useState } from "react";
import {
  Link,
  useNavigate,
  useParams,
} from "react-router-dom";

import {
  ArrowLeft,
  CirclePlus,
  TrendingUp,
  ShieldCheck,
  Check,
  AlertCircle,
  Wallet,
} from "lucide-react";

import { crearIngreso } from "../../services/api";

import PageContainer from "../../components/ui/PageContainer";

function RegistrarIngresoPage() {

  const { id } = useParams();
  const navigate = useNavigate();

  const [concepto, setConcepto] = useState("");
  const [monto, setMonto] = useState("");
  const [fecha, setFecha] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  // =========================
  // REGISTRAR INGRESO
  // =========================

  const registrarIngreso = async () => {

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

      await crearIngreso(consorcioId, {
        concepto: concepto.trim(),
        monto: montoNumero,
        fecha,
      });

      navigate(`/consorcios/${consorcioId}`);

    } catch (err) {

      setError(
        err instanceof Error
          ? err.message
          : "No se pudo registrar el ingreso."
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

      <section className="finance-hub movement-create-hub movement-create-hub--income">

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

            <CirclePlus size={28} />

          </div>

          <div>

            <span className="movement-create-hub__eyebrow">

              ADMINISTRACIÓN ECONÓMICA

            </span>

            <h1>Registrar ingreso</h1>

            <p>
              Incorporá fondos a tu comunidad.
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
            void registrarIngreso();
          }}
        >

          <div className="movement-create-hub__form-heading">

            <div className="movement-create-hub__form-icon">

              <Wallet size={23} />

            </div>

            <div>

              <h2>Datos del ingreso</h2>

              <p>
                Completá la información del movimiento.
              </p>

            </div>

          </div>

          {/* CONCEPTO */}

          <div className="movement-create-hub__field">

            <label htmlFor="concepto-ingreso">
              Concepto
            </label>

            <input
              id="concepto-ingreso"
              type="text"
              placeholder="Ej: Alquiler de espacio común"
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

              <label htmlFor="monto-ingreso">
                Importe
              </label>

              <div className="movement-create-hub__money-input">

                <span>$</span>

                <input
                  id="monto-ingreso"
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

              <label htmlFor="fecha-ingreso">
                Fecha
              </label>

              <input
                id="fecha-ingreso"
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

            <TrendingUp size={25} />

            <div>

              <strong>
                Impacto económico
              </strong>

              <p>
                El ingreso incrementará el saldo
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
                : "Registrar ingreso"}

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
              Cada movimiento contribuye al registro
              financiero de tu comunidad.
            </p>

          </div>

        </footer>

      </section>

    </PageContainer>

  );

}

export default RegistrarIngresoPage;
