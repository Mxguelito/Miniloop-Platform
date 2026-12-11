
import { useEffect, useState } from "react";
import {
  Link,
  useNavigate,
  useSearchParams,
} from "react-router-dom";

import {
  crearConsorcio,
  obtenerPlan,
} from "../../services/api";

import type { Plan } from "../../services/api";

import PageContainer from "../../components/ui/PageContainer";
import PageHeader from "../../components/ui/PageHeader";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import FormField from "../../components/ui/FormField";

function CrearConsorcioPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const planCodigo = searchParams.get("plan");

  const [nombre, setNombre] = useState("");
  const [direccion, setDireccion] = useState("");

  const [plan, setPlan] = useState<Plan | null>(null);
  const [cargandoPlan, setCargandoPlan] = useState(
    Boolean(planCodigo)
  );
  const [errorPlan, setErrorPlan] = useState("");

  const [error, setError] = useState("");
  const [creando, setCreando] = useState(false);

  // =========================
  // OBTENER PLAN SELECCIONADO
  // =========================

  useEffect(() => {
    let vigente = true;

    setPlan(null);
    setErrorPlan("");

    if (!planCodigo) {
      setCargandoPlan(false);
      return;
    }

    setCargandoPlan(true);

    obtenerPlan(planCodigo)
      .then((resultado) => {
        if (vigente) {
          setPlan(resultado);
        }
      })
      .catch((err) => {
        if (vigente) {
          setErrorPlan(
            err instanceof Error
              ? err.message
              : "No se pudo obtener el plan."
          );
        }
      })
      .finally(() => {
        if (vigente) {
          setCargandoPlan(false);
        }
      });

    return () => {
      vigente = false;
    };
  }, [planCodigo]);

  // =========================
  // FORMATEAR PRECIO
  // =========================

  const formatearPrecio = (plan: Plan) => {
    return new Intl.NumberFormat("es-AR", {
      style: "currency",
      currency: plan.moneda,
      maximumFractionDigits: 0,
    }).format(Number(plan.precio_mensual));
  };


  // =========================
  // CREAR CONSORCIO
  // =========================

  const guardarConsorcio = async () => {
    if (creando) return;

    try {
      setError("");

      const nombreLimpio = nombre.trim();
      const direccionLimpia = direccion.trim();

      if (!nombreLimpio || !direccionLimpia) {
        setError(
          "Completá todos los campos para crear el consorcio."
        );
        return;
      }

      if (!planCodigo) {
        setError("Debés seleccionar un plan comercial.");
        return;
      }

      if (
        !plan ||
        !plan.activo ||
        cargandoPlan ||
        errorPlan ||
        plan.codigo !== planCodigo.trim().toLowerCase()
      ) {
        setError("El plan seleccionado no está disponible.");
        return;
      }

      setCreando(true);

      const consorcio = await crearConsorcio({
        nombre: nombreLimpio,
        direccion: direccionLimpia,
        plan_codigo: plan.codigo,
      });

      navigate(`/consorcios/${consorcio.id}`, {
        replace: true,
      });

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo crear el consorcio."
      );
    } finally {
      setCreando(false);
    }
  };


  // =========================
  // VISTA
  // =========================

  return (
    <PageContainer>

      <section className="consortium-create-page">

        <Link
          className="back-link"
          to={
            planCodigo
              ? "/soluciones/consorcios#planes"
              : "/app"
          }
        >
          {planCodigo
            ? "← Volver a los planes"
            : "← Volver al inicio"}
        </Link>

        <PageHeader
          title={
            planCodigo
              ? "Configurá tu consorcio"
              : "Crear consorcio"
          }
          description={
            planCodigo
              ? "Estás a un paso de preparar tu suscripción a MiniLoop."
              : "Creá el espacio de tu comunidad en MiniLoop."
          }
        />


        {!planCodigo && (
          <Card className="consortium-form-card">
            <div className="consortium-form-card__header">

              <h2>Seleccioná tu plan</h2>

              <p>
                Elegí el plan que mejor se adapte a tu
                comunidad para continuar.
              </p>

              <Link
                className="back-link"
                to="/soluciones/consorcios#planes"
              >
                Ver planes disponibles →
              </Link>

            </div>
          </Card>
        )}


        {/* PLAN SELECCIONADO */}

        {planCodigo && (
          <Card className="consortium-form-card">

            <div className="consortium-form-card__header">

              <h2>Tu plan seleccionado</h2>

              {cargandoPlan && (
                <p>Cargando información del plan...</p>
              )}

              {errorPlan && (
                <div className="error-message">
                  {errorPlan}
                </div>
              )}

              {!cargandoPlan && !errorPlan && plan && (
                <>

                  <p>MiniLoop {plan.nombre}</p>

                  <h2>
                    {formatearPrecio(plan)} / mes
                  </h2>

                  <p>
                    Hasta {plan.limite_unidades} unidades
                    por consorcio.
                  </p>

                  <p>
                    Moneda: {plan.moneda}
                  </p>

                </>
              )}

              <Link
                className="back-link"
                to="/soluciones/consorcios#planes"
              >
                Cambiar plan
              </Link>

            </div>

          </Card>
        )}

        {/* DATOS DEL CONSORCIO */}

        <Card className="consortium-form-card">

          <div className="consortium-form-card__header">

            <h2>Datos del consorcio</h2>

            <p>
              Solo necesitamos la información básica
              para empezar.
            </p>

          </div>

          <div className="consortium-form">

            <FormField
              label="Nombre"
              placeholder="Ej: Consorcio Las Palmeras"
              value={nombre}
              onChange={(e) =>
                setNombre(e.target.value)
              }
              disabled={creando}
            />

            <FormField
              label="Dirección"
              placeholder="Ej: Av. Corrientes 1234"
              value={direccion}
              onChange={(e) =>
                setDireccion(e.target.value)
              }
              disabled={creando}
            />

            {error && (
              <div className="error-message">
                {error}
              </div>
            )}

            <div className="consortium-form__actions">

              <Button
                variant="secondary"
                disabled={creando}
                onClick={() =>
                  navigate(
                    planCodigo
                      ? "/soluciones/consorcios#planes"
                      : "/app"
                  )
                }
              >
                Cancelar
              </Button>


              <Button
                disabled={
                  creando ||
                  !planCodigo ||
                  cargandoPlan ||
                  Boolean(errorPlan) ||
                  !plan ||
                  !plan.activo ||
                  plan.codigo !== planCodigo.trim().toLowerCase()
                }
                onClick={guardarConsorcio}
              >
                {creando
                  ? "Creando..."
                  : "Preparar suscripción"}
              </Button>


            </div>

          </div>

        </Card>

      </section>

    </PageContainer>
  );
}

export default CrearConsorcioPage;
