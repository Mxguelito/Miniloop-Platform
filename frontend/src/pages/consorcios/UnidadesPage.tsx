import BrandMark from "../../components/branding/BrandMark";

import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import {
  ArrowLeft,
  Building2,
  DoorOpen,
  Plus,
  PlusCircle,
  Ruler,
  Layers,
  CheckCircle2,
  LoaderCircle,
  ShieldCheck,
} from "lucide-react";

import {
  crearUnidad,
  obtenerConsorcio,
  listarUnidades,
} from "../../services/api";

import type { Unidad } from "../../services/api";

import PageContainer from "../../components/ui/PageContainer";
import LoadingState from "../../components/ui/LoadingState";

function UnidadesPage() {

  const { id } = useParams();

  const [esAdministrador, setEsAdministrador] = useState(false);
  const [unidades, setUnidades] =
    useState<Unidad[]>([]);

  const [identificador, setIdentificador] =
    useState("");

  const [metrosCuadrados, setMetrosCuadrados] =
    useState("");

  const [cargando, setCargando] =
    useState(true);

  const [guardando, setGuardando] =
    useState(false);

  const [error, setError] =
    useState("");

  const [errorCarga, setErrorCarga] =
    useState("");

  const [mensaje, setMensaje] =
    useState("");

  // =========================
  // CARGAR UNIDADES
  // =========================

  useEffect(() => {

    let activo = true;

    const cargarUnidades = async () => {

      try {

        setCargando(true);
        setEsAdministrador(false);
        setError("");
        setErrorCarga("");
        setMensaje("");
        setUnidades([]);

        const consorcioId = Number(id);

        if (!consorcioId) {
          throw new Error("Consorcio inválido");
        }

        const consorcio = await obtenerConsorcio(consorcioId);
        if (consorcio.rol !== "ADMINISTRADOR") {
          throw new Error("La gestión de unidades está reservada a la administración. Consultá tu asignación en Miembros.");
        }
        const data = await listarUnidades(consorcioId);

        if (activo) {
          setEsAdministrador(true);
          setUnidades(data);
        }

      } catch (err) {

        if (activo) {

          setErrorCarga(
            err instanceof Error
              ? err.message
              : "No pudimos cargar las unidades."
          );

        }

      } finally {

        if (activo) {
          setCargando(false);
        }

      }

    };

    void cargarUnidades();

    return () => {
      activo = false;
    };

  }, [id]);

  // =========================
  // CREAR UNIDAD
  // =========================

  const guardarUnidad = async () => {

    if (guardando || !esAdministrador) {
      return;
    }

    setError("");
    setMensaje("");

    const consorcioId = Number(id);

    if (!consorcioId) {
      setError("Consorcio inválido.");
      return;
    }

    const nombreUnidad =
      identificador.trim();

    const metrosNumero =
      metrosCuadrados.trim()
        ? Number(metrosCuadrados)
        : null;

    if (!nombreUnidad) {

      setError(
        "Ingresá el identificador de la unidad."
      );

      return;

    }

    if (
      metrosNumero !== null &&
      (
        !Number.isFinite(metrosNumero) ||
        metrosNumero <= 0
      )
    ) {

      setError(
        "Ingresá metros cuadrados válidos."
      );

      return;

    }

    try {

      setGuardando(true);

      await crearUnidad(
        consorcioId,
        {
          identificador: nombreUnidad,
          metros_cuadrados: metrosNumero,
        }
      );

      setIdentificador("");
      setMetrosCuadrados("");

      setMensaje(
        "Unidad agregada correctamente."
      );

      try {

        const data =
          await listarUnidades(consorcioId);

        setUnidades(data);
        setErrorCarga("");

      } catch {

        setErrorCarga(
          "La unidad fue registrada, pero no pudimos actualizar el listado. Recargá la página."
        );

      }

    } catch (err) {

      setError(
        err instanceof Error
          ? err.message
          : "No pudimos registrar la unidad."
      );

    } finally {

      setGuardando(false);

    }

  };

  // =========================
  // FORMATO DE SUPERFICIE
  // =========================

  const formatearSuperficie = (
    metros: number | string
  ) =>
    Number(metros).toLocaleString("es-AR", {
      maximumFractionDigits: 2,
    });

  // =========================
  // VISTA
  // =========================

  return (

    <PageContainer>

      <section className="finance-hub units-hub">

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

          <div className="finance-hub__header-icon units-hub__header-icon">

            <Building2 size={28} />

          </div>

          <div>

            <h1>Unidades</h1>

            <p>
              Administrá los departamentos
              de tu comunidad.
            </p>

          </div>

        </header>

        {/* MENSAJES */}

        {errorCarga && (

          <div
            className="finance-hub__error"
            role="alert"
          >

            {errorCarga}

          </div>

        )}

        {mensaje && (

          <div
            className="units-hub__success"
            role="status"
          >

            <CheckCircle2 size={20} />

            {mensaje}

          </div>

        )}

        {cargando && (

          <LoadingState
            message="Cargando unidades..."
          />

        )}

        {!cargando && !errorCarga && esAdministrador && (

          <>

            {/* RESUMEN */}

            <article className="units-hub__summary">

              <div className="units-hub__summary-content">

                <span>
                  Unidades registradas
                </span>

                <strong>
                  {unidades.length}
                </strong>

                <small>
                  Departamentos del consorcio
                </small>

              </div>

              <div className="units-hub__summary-icon">

                <Building2 size={36} />

              </div>

            </article>

            {/* FORMULARIO */}

            <article className="units-hub__form-card">

              <div className="units-hub__section-heading">

                <div className="units-hub__section-icon">

                  <PlusCircle size={23} />

                </div>

                <div>

                  <h2>Agregar unidad</h2>

                  <p>
                    Registrá un nuevo departamento
                    en tu consorcio.
                  </p>

                </div>

              </div>

              <form
                className="units-hub__form"
                onSubmit={(event) => {

                  event.preventDefault();

                  void guardarUnidad();

                }}
              >

                <div className="units-hub__fields">

                  <div className="units-hub__field">

                    <label htmlFor="unidad-identificador">

                      Unidad

                    </label>

                    <div className="units-hub__input">

                      <DoorOpen size={19} />

                      <input
                        id="unidad-identificador"
                        type="text"
                        placeholder="Ej.: 1° A"
                        value={identificador}
                        disabled={guardando}
                        required
                        onChange={(event) =>
                          setIdentificador(
                            event.target.value
                          )
                        }
                      />

                    </div>

                  </div>

                  <div className="units-hub__field">

                    <label htmlFor="unidad-superficie">

                      Metros cuadrados

                      <small>Opcional</small>

                    </label>

                    <div className="units-hub__input">

                      <Ruler size={19} />

                      <input
                        id="unidad-superficie"
                        type="number"
                        min="0"
                        step="any"
                        inputMode="decimal"
                        placeholder="Ej.: 50"
                        value={metrosCuadrados}
                        disabled={guardando}
                        onChange={(event) =>
                          setMetrosCuadrados(
                            event.target.value
                          )
                        }
                      />

                      <span>m²</span>

                    </div>

                  </div>

                </div>

                {error && (

                  <div
                    className="finance-hub__error"
                    role="alert"
                  >

                    {error}

                  </div>

                )}

                <button
                  type="submit"
                  className="units-hub__submit"
                  disabled={guardando}
                >

                  {guardando ? (

                    <LoaderCircle
                      size={19}
                      className="units-hub__spinner"
                    />

                  ) : (

                    <Plus size={19} />

                  )}

                  {guardando
                    ? "Guardando..."
                    : "Registrar unidad"}

                </button>

              </form>

            </article>

            {/* LISTADO */}

            <div className="units-hub__list-header">

              <div>

                <h2>Unidades del consorcio</h2>

                <p>
                  Consultá los departamentos registrados.
                </p>

              </div>

              <span className="units-hub__count">

                <Layers size={15} />

                {unidades.length}{" "}

                {unidades.length === 1
                  ? "unidad"
                  : "unidades"}

              </span>

            </div>

            {unidades.length === 0 ? (

              <article className="units-hub__empty">

                <Building2 size={32} />

                <h3>Todavía no hay unidades</h3>

                <p>
                  Registrá la primera unidad
                  de tu consorcio.
                </p>

              </article>

            ) : (

              <div className="units-hub__list">

                {unidades.map((unidad) => (

                  <article
                    key={unidad.id}
                    className="units-hub__card"
                  >

                    <div className="units-hub__unit-icon">

                      <DoorOpen size={25} />

                    </div>

                    <div className="units-hub__unit-info">

                      <span>UNIDAD</span>

                      <h3>
                        {unidad.identificador}
                      </h3>

                    </div>

                    <div className="units-hub__surface">

                      <Ruler size={16} />

                      {unidad.metros_cuadrados != null
                        ? `${formatearSuperficie(
                            unidad.metros_cuadrados
                          )} m²`
                        : "Sin superficie informada"}

                    </div>

                  </article>

                ))}

              </div>

            )}

            {/* INFORMACIÓN */}

            <footer className="finance-hub__footer">

              <ShieldCheck size={22} />

              <div>

                <strong>
                  Administración organizada
                </strong>

                <p>
                  Cada unidad puede tener sus propias
                  expensas y movimientos asociados.
                </p>

              </div>

            </footer>

          </>

        )}

      </section>

    </PageContainer>

  );

}

export default UnidadesPage;
