import BrandMark from "../../components/branding/BrandMark";
import { useEffect, useState } from "react";
import {
  Link,
  useNavigate,
  useSearchParams,
} from "react-router-dom";

import {
  ArrowLeft,
  ArrowRight,
  Building,
  Building2,
  Landmark,
  Check,
  CheckCircle2,
  ShieldCheck,
  MapPin,
  Sparkles,
  CreditCard,
  Loader2,
  Layers,
} from "lucide-react";

import {
  crearConsorcio,
  listarPlanes,
  listarZonas,
  type Zona,
  type Plan,
} from "../../services/api";

import PageContainer from "../../components/ui/PageContainer";

const presentacionPlanes = {
  essential: {
    icon: Building,
    descripcion: "El comienzo de una comunidad organizada.",
  },
  professional: {
    icon: Building2,
    descripcion: "Más espacio para una comunidad que crece.",
  },
  business: {
    icon: Landmark,
    descripcion: "Una solución para grandes comunidades.",
  },
};

const beneficios = [
  "Gestión integral de expensas",
  "Transparencia económica",
  "Control de ingresos y gastos",
  "Comunicados y gestión de miembros",
  "Comprobantes y reportes PDF",
];

function formatearPrecio(plan: Plan) {
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: plan.moneda,
    maximumFractionDigits: 2,
    minimumFractionDigits: 0,
  }).format(Number(plan.precio_mensual));
}

function CrearConsorcioPage() {
  const navigate = useNavigate();

  const [searchParams, setSearchParams] =
    useSearchParams();

  const planCodigo = searchParams.get("plan");

  const [planes, setPlanes] = useState<Plan[]>([]);
  const [cargando, setCargando] = useState(true);
  const [errorPlanes, setErrorPlanes] = useState("");

  const [nombre, setNombre] = useState("");
  const [direccion, setDireccion] = useState("");

  const [zonas, setZonas] = useState<Zona[]>([]);
  const [zona, setZona] = useState("");
  const [estadoZonas, setEstadoZonas] = useState<"cargando" | "lista" | "error">("cargando");
  const [intentoZonas, setIntentoZonas] = useState(0);

  useEffect(() => {
    let vigente = true;
    setEstadoZonas("cargando");
    listarZonas().then(data => {
      if (!vigente) return;
      const activas = data.filter(z => z.estado === "ACTIVA").sort((a, b) => a.nombre.localeCompare(b.nombre, "es-AR"));
      setZonas(activas);
      setZona(prev => prev === "sin-zona" || activas.some(z => String(z.id) === prev) ? prev : "");
      setEstadoZonas("lista");
    }).catch(() => { if (vigente) setEstadoZonas("error"); });
    return () => { vigente = false; };
  }, [intentoZonas]);

  const [error, setError] = useState("");
  const [creando, setCreando] = useState(false);

  const planSeleccionado = planes.find(
    (plan) => plan.codigo === planCodigo
  );

  // =========================
  // CARGAR PLANES
  // =========================

  useEffect(() => {
    let vigente = true;

    listarPlanes()
      .then((data) => {
        if (vigente) {
          setPlanes(
            data
              .filter((plan) => plan.activo)
              .sort(
                (a, b) =>
                  a.limite_unidades - b.limite_unidades
              )
          );
        }
      })
      .catch((err) => {
        if (vigente) {
          setErrorPlanes(
            err instanceof Error
              ? err.message
              : "No pudimos cargar los planes."
          );
        }
      })
      .finally(() => {
        if (vigente) {
          setCargando(false);
        }
      });

    return () => {
      vigente = false;
    };
  }, []);

  // =========================
  // SELECCIONAR PLAN
  // =========================

  const seleccionarPlan = (codigo: string) => {
    if (creando) return;

    setError("");

    setSearchParams(
      { plan: codigo },
      { replace: true }
    );
  };

  // =========================
  // CREAR CONSORCIO
  // =========================

  const guardarConsorcio = async () => {
    if (creando) return;

    setError("");

    if (!planSeleccionado) {
      setError("Seleccioná un plan para continuar.");
      return;
    }

    if (!nombre.trim() || !direccion.trim()) {
      setError("Completá los datos de tu comunidad.");
      return;
    }

    if (estadoZonas !== "lista" || !zona || (zona !== "sin-zona" && !zonas.some(z => String(z.id) === zona))) {
      setError("Confirmá el barrio o elegí continuar sin zona comercial.");
      return;
    }

    try {
      setCreando(true);

      const consorcio = await crearConsorcio({
        nombre: nombre.trim(),
        direccion: direccion.trim(),
        plan_codigo: planSeleccionado.codigo,
        zona_id: zona === "sin-zona" ? null : Number(zona),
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

  return (
    <PageContainer>
      <section className="ml-onboarding">

        {/* NAVEGACIÓN */}

        <nav className="ml-onboarding__nav">
          <Link
            to="/consorcios"
            className="ml-onboarding__back"
          >
            <ArrowLeft size={18} />
            Mis consorcios
          </Link>

          <span className="ml-onboarding__brand"><BrandMark /></span>
        </nav>

        {/* PRESENTACIÓN */}

        <header className="ml-onboarding__hero">
          <div className="ml-onboarding__eyebrow">
            <Sparkles size={16} />
            UNA NUEVA FORMA DE VIVIR EN COMUNIDAD
          </div>

          <h1>
            Tu comunidad.
            <br />
            <span>Un nuevo comienzo.</span>
          </h1>

          <p>
            Organizá, conectá y administrá tu consorcio
            desde un único lugar.
          </p>

          <div className="ml-onboarding__steps">
            <span className="is-current">
              <span>1</span>
              Configuración
            </span>

            <i />

            <span>
              <span>2</span>
              Suscripción
            </span>

            <i />

            <span>
              <span>3</span>
              Activación
            </span>
          </div>
        </header>

        {/* PLANES */}

        <section className="ml-onboarding__section">
          <div className="ml-onboarding__heading">
            <span className="ml-onboarding__number">
              01
            </span>

            <div>
              <h2>Elegí tu plan</h2>
              <p>
                Las mismas herramientas.
                La capacidad que tu comunidad necesita.
              </p>
            </div>
          </div>

          {cargando && (
            <div className="ml-onboarding__loading">
              <Loader2 size={22} />
              Cargando planes disponibles...
            </div>
          )}

          {errorPlanes && (
            <div className="ml-onboarding__error">
              {errorPlanes}
            </div>
          )}

          {!cargando &&
            !errorPlanes &&
            planes.length === 0 && (
              <p>No hay planes disponibles actualmente.</p>
            )}

          <div className="ml-onboarding__plans">
            {planes.map((plan) => {
              const presentacion =
                presentacionPlanes[
                  plan.codigo as keyof typeof presentacionPlanes
                ];

              const Icon =
                presentacion?.icon ?? Building2;

              const seleccionado =
                plan.codigo === planCodigo;

              return (
                <button
                  type="button"
                  key={plan.id}
                  disabled={creando}
                  aria-pressed={seleccionado}
                  onClick={() =>
                    seleccionarPlan(plan.codigo)
                  }
                  className={`ml-plan ${
                    seleccionado ? "ml-plan--selected" : ""
                  }`}
                >
                  <div className="ml-plan__top">
                    <div className="ml-plan__icon">
                      <Icon size={27} />
                    </div>

                    <span className="ml-plan__radio">
                      {seleccionado && <Check size={15} />}
                    </span>
                  </div>

                  <h3>{plan.nombre}</h3>

                  <p className="ml-plan__description">
                    {presentacion?.descripcion ??
                      "Administrá tu comunidad con AURALOVI."}
                  </p>

                  <div className="ml-plan__price">
                    <strong>
                      {formatearPrecio(plan)}
                    </strong>

                    <span>{plan.moneda} / mes</span>
                  </div>

                  <div className="ml-plan__capacity">
                    <Layers size={17} />
                    Hasta {plan.limite_unidades} unidades
                  </div>

                  <div className="ml-plan__action">
                    {seleccionado ? (
                      <>
                        <CheckCircle2 size={18} />
                        Plan seleccionado
                      </>
                    ) : (
                      <>
                        Seleccionar plan
                        <ArrowRight size={17} />
                      </>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* DATOS Y RESUMEN */}

        <div className="ml-onboarding__checkout">

          <section className="ml-onboarding__panel">
            <div className="ml-onboarding__heading">
              <span className="ml-onboarding__number">
                02
              </span>

              <div>
                <h2>Tu comunidad</h2>
                <p>
                  Contanos dónde empieza esta historia.
                </p>
              </div>
            </div>

            <form
              className="ml-onboarding__form"
              onSubmit={(e) => {
                e.preventDefault();
                void guardarConsorcio();
              }}
            >
              <label>
                Nombre del consorcio

                <div className="ml-onboarding__input">
                  <Building2 size={20} />

                  <input
                    required
                    value={nombre}
                    disabled={creando}
                    placeholder="Ej: Consorcio Las Palmeras"
                    onChange={(e) =>
                      setNombre(e.target.value)
                    }
                  />
                </div>
              </label>

              <label>
                Dirección

                <div className="ml-onboarding__input">
                  <MapPin size={20} />

                  <input
                    required
                    value={direccion}
                    disabled={creando}
                    placeholder="Ej: Av. Corrientes 1234"
                    onChange={(e) =>
                      setDireccion(e.target.value)
                    }
                  />
                </div>
              </label>

              <div className="ml-onboarding__zone">
                <label htmlFor="alta-consorcio-zona">
                  <span className="ml-onboarding__zone-title"><MapPin size={20}/> Barrio o zona comercial</span>
                  <select id="alta-consorcio-zona" required value={zona} disabled={creando || estadoZonas !== "lista"}
                    onChange={e => { setZona(e.target.value); setError(""); }}>
                    <option value="">{estadoZonas === "cargando" ? "Cargando barrios…" : "Seleccioná el barrio"}</option>
                    {zonas.map(z => <option key={z.id} value={z.id}>{z.nombre}</option>)}
                    <option value="sin-zona">Mi barrio no está disponible / prefiero no vincularlo</option>
                  </select>
                </label>
                {estadoZonas === "error" ? <div role="alert">No pudimos consultar las zonas. <button type="button" onClick={() => setIntentoZonas(i => i + 1)}>Reintentar</button></div> :
                  <p>{estadoZonas === "lista" && !zonas.length ? "Todavía no hay barrios habilitados. Podés continuar sin vincular uno." : "Elegí el barrio real del consorcio para mostrar los comercios de esa zona. Podés cambiarlo más adelante."}</p>}
                {zona && zona !== "sin-zona" && <p className="ml-onboarding__zone-confirm"><CheckCircle2 size={17}/> {zonas.find(z => String(z.id) === zona)?.nombre} · se guardará al crear el consorcio.</p>}
                {zona === "sin-zona" && <p>Podrás vincular un barrio cuando esté disponible.</p>}
              </div>

              <div className="ml-onboarding__benefits">
                <h3>
                  Todo lo que tu comunidad necesita
                </h3>

                {beneficios.map((beneficio) => (
                  <div key={beneficio}>
                    <CheckCircle2 size={18} />
                    <span>{beneficio}</span>
                  </div>
                ))}
              </div>

              {error && (
                <div
                  role="alert"
                  className="ml-onboarding__error"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                className="ml-onboarding__submit"
                disabled={
                  creando ||
                  cargando ||
                  !planSeleccionado ||
                  !nombre.trim() ||
                  !direccion.trim() ||
                  estadoZonas !== "lista" || !zona
                }
              >
                {creando ? (
                  <>
                    <Loader2 size={20} />
                    Preparando tu comunidad...
                  </>
                ) : (
                  <>
                    Continuar con la suscripción
                    <ArrowRight size={20} />
                  </>
                )}
              </button>
            </form>
          </section>

          {/* RESUMEN COMERCIAL */}

          <aside className="ml-onboarding__summary">
            <div className="ml-summary__icon">
              <CreditCard size={26} />
            </div>

            <span className="ml-summary__eyebrow">
              TU SUSCRIPCIÓN
            </span>

            <h2>Resumen del plan</h2>

            {planSeleccionado ? (
              <>
                <div className="ml-summary__line">
                  <span>Plan</span>
                  <strong>
                    {planSeleccionado.nombre}
                  </strong>
                </div>

                <div className="ml-summary__line">
                  <span>Capacidad</span>
                  <strong>
                    {planSeleccionado.limite_unidades} unidades
                  </strong>
                </div>

                <div className="ml-summary__line">
                  <span>Facturación</span>
                  <strong>Mensual</strong>
                </div>

                <div className="ml-summary__total">
                  <span>Total mensual</span>

                  <strong>
                    {formatearPrecio(planSeleccionado)}
                  </strong>

                  <small>
                    {planSeleccionado.moneda} / mes por consorcio
                  </small>
                </div>
              </>
            ) : (
              <div className="ml-summary__empty">
                Seleccioná un plan para conocer el
                importe de tu suscripción.
              </div>
            )}

            <div className="ml-summary__security">
              <ShieldCheck size={23} />

              <div>
                <strong>Contratación segura</strong>

                <p>
                  En el siguiente paso podrás continuar
                  con Mercado Pago.
                </p>
              </div>
            </div>

            <p className="ml-summary__note">
              Todavía no se realizará ningún cobro.
            </p>
          </aside>
        </div>

        <footer className="ml-onboarding__footer">
          <Sparkles size={16} />
          AURALOVI · Comunidades que crecen juntas.
        </footer>
      </section>
    </PageContainer>
  );
}

export default CrearConsorcioPage;