import { useEffect, useState } from "react";
import { listarPlanes, type Plan } from "../services/api";
import { obtenerRutaConPlan } from "../utils/plan";
import { Link } from "react-router-dom";

import {
  ArrowLeft,
  ArrowRight,
  Building,
  Building2,
  Landmark,
  Check,
  ShieldCheck,
  Wallet,
  Receipt,
  Users,
  Megaphone,
  ChartNoAxesCombined,
  FileText,
  Layers,
} from "lucide-react";

import consorcio3d from "../assets/landing/landing-consorcio-3d.webp";

import "../styles/components/consorcios-landing.css";


const planPresentation: Record<
  string,
  {
    description: string;
    icon: typeof Building;
    featured: boolean;
  }
> = {
  essential: {
    description:
      "El comienzo de una comunidad organizada.",
    icon: Building,
    featured: false,
  },

  professional: {
    description:
      "Más capacidad para una comunidad que crece.",
    icon: Building2,
    featured: true,
  },

  business: {
    description:
      "Una solución para grandes comunidades.",
    icon: Landmark,
    featured: false,
  },
};


const planFeatures = [
  "Gestión integral de expensas",
  "Control de ingresos y gastos",
  "Transparencia económica",
  "Gestión de propietarios",
  "Comunicados digitales",
  "Comprobantes y reportes PDF",
  "Invitaciones sin costo adicional",
];

const features = [
  {
    icon: Wallet,
    title: "Control económico",
    description:
      "Centralizá los ingresos, gastos y movimientos económicos de tu comunidad.",
  },
  {
    icon: Receipt,
    title: "Gestión de expensas",
    description:
      "Generá liquidaciones y registrá pagos desde un único lugar.",
  },
  {
    icon: ChartNoAxesCombined,
    title: "Transparencia financiera",
    description:
      "Conocé el estado económico del consorcio con información clara y organizada.",
  },
  {
    icon: Users,
    title: "Comunidad conectada",
    description:
      "Administrá unidades, propietarios e invitaciones de manera simple.",
  },
  {
    icon: Megaphone,
    title: "Comunicación centralizada",
    description:
      "Compartí comunicados importantes con los integrantes del consorcio.",
  },
  {
    icon: FileText,
    title: "Documentación digital",
    description:
      "Consultá comprobantes y descargá reportes económicos en PDF.",
  },
];

const questions = [
  {
    question: "¿El precio es por propietario o por consorcio?",
    answer:
      "El precio corresponde a una suscripción mensual por consorcio. No se cobra una suscripción individual a cada propietario.",
  },
  {
    question: "¿Todos los planes incluyen las mismas funciones?",
    answer:
      "Sí. La diferencia entre los planes es la cantidad máxima de unidades que podés administrar.",
  },
  {
    question: "¿Qué pasa si mi comunidad necesita más unidades?",
    answer:
      "El modelo comercial contempla cambiar a un plan de mayor capacidad cuando tu comunidad lo necesite.",
  },
  {
    question: "¿Los propietarios pueden consultar las expensas?",
    answer:
      "Sí. Los propietarios pueden consultar sus expensas y la información económica disponible para los miembros del consorcio.",
  },
  {
    question: "¿Necesito instalar algún programa?",
    answer:
      "No. MiniLoop funciona desde el navegador de tu computadora, tablet o teléfono.",
  },
];

const formatPrice = (price: number) =>
  new Intl.NumberFormat("es-AR").format(price);

function ConsorciosLandingPage() {

  const [planes, setPlanes] = useState<Plan[]>([]);
  const [cargandoPlanes, setCargandoPlanes] = useState(true);
  const [errorPlanes, setErrorPlanes] = useState("");

  useEffect(() => {
    let activo = true;

    listarPlanes()
      .then((data) => {
        if (activo) {
          setPlanes(data);
        }
      })
      .catch((error: unknown) => {
        if (activo) {
          setErrorPlanes(
            error instanceof Error
              ? error.message
              : "No se pudieron cargar los planes"
          );
        }
      })
      .finally(() => {
        if (activo) {
          setCargandoPlanes(false);
        }
      });

    return () => {
      activo = false;
    };
  }, []);

  const plans = planes.map((plan) => {
    const presentation = planPresentation[plan.codigo];

    return {
      id: plan.codigo,
      name: plan.nombre,
      price: Number(plan.precio_mensual),
      currency: plan.moneda,
      units: plan.limite_unidades,
      description:
        presentation?.description ??
        "Una solución para tu comunidad.",
      icon: presentation?.icon ?? Building,
      featured: presentation?.featured ?? false,
    };
  });

  return (
    <main className="cl-page">
      {/* NAVIGATION */}

      <header className="cl-navbar">
        <div className="cl-container cl-navbar__inner">
          <Link to="/" className="cl-brand">
            <span className="cl-brand__symbol">∞</span>
            MINILOOP
          </Link>

          <nav className="cl-navbar__links">
            <a href="#funciones">Funciones</a>
            <a href="#planes">Planes</a>
            <Link to="/login">Iniciar sesión</Link>
          </nav>

          <a href="#planes" className="cl-button cl-button--primary">
            Ver planes
            <ArrowRight size={16} />
          </a>
        </div>
      </header>

      {/* HERO */}

      <section className="cl-hero cl-container">
        <div className="cl-hero__content">
          <Link to="/" className="cl-back">
            <ArrowLeft size={16} />
            Volver al inicio
          </Link>

          <span className="cl-eyebrow">
            <span className="cl-eyebrow__dot" />
            MINILOOP CONSORCIOS
          </span>

          <h1>
            Menos administración.
            <span> Más transparencia.</span>
          </h1>

          <p>
            Expensas, ingresos, gastos y comunicación.
            Toda tu comunidad conectada desde una sola
            plataforma.
          </p>

          <div className="cl-hero__actions">
            <a
              href="#planes"
              className="cl-button cl-button--primary"
            >
              Elegir mi plan
              <ArrowRight size={18} />
            </a>

            <a
              href="#funciones"
              className="cl-button cl-button--secondary"
            >
              Conocer funciones
            </a>
          </div>

          <div className="cl-hero__note">
            <ShieldCheck size={17} />
            Una comunidad organizada. Una sola plataforma.
          </div>
        </div>

        <div className="cl-hero__visual">
          <div className="cl-hero__beam" />
          <div className="cl-hero__orbit cl-hero__orbit--one" />
          <div className="cl-hero__orbit cl-hero__orbit--two" />

          <img
            src={consorcio3d}
            alt="Comunidad residencial MiniLoop"
            className="cl-hero__image"
            fetchPriority="high"
          />

          <div className="cl-floating cl-floating--top">
            <div className="cl-floating__icon">
              <ShieldCheck size={22} />
            </div>
            <div>
              <small>Tu comunidad</small>
              <strong>Administración transparente</strong>
            </div>
          </div>

          <div className="cl-floating cl-floating--bottom">
            <div className="cl-floating__icon">
              <Building2 size={22} />
            </div>
            <div>
              <small>Todo conectado</small>
              <strong>Gestión centralizada</strong>
            </div>
          </div>
        </div>
      </section>

      {/* PRODUCT PREVIEW */}

      <section className="cl-preview cl-container">
        <div className="cl-section-heading">
          <span className="cl-eyebrow">CONTROL EN TIEMPO REAL</span>

          <h2>
            Tu economía.
            <span> Más clara que nunca.</span>
          </h2>

          <p>
            Toda la información económica de tu comunidad,
            organizada en un solo lugar.
          </p>
        </div>

        <div className="cl-dashboard">
          <div className="cl-dashboard__header">
            <div>
              <span className="cl-eyebrow">
                RESUMEN ECONÓMICO
              </span>
              <h3>Estado de tu comunidad</h3>
            </div>

            <span className="cl-demo-label">
              Datos ilustrativos
            </span>
          </div>

          <div className="cl-dashboard__metrics">
            <div className="cl-metric">
              <Wallet size={22} />
              <span>Ingresos</span>
              <strong>$850.000</strong>
            </div>

            <div className="cl-metric">
              <Receipt size={22} />
              <span>Gastos</span>
              <strong>$320.000</strong>
            </div>

            <div className="cl-metric cl-metric--balance">
              <ChartNoAxesCombined size={22} />
              <span>Balance disponible</span>
              <strong>$530.000</strong>
            </div>
          </div>

          <div className="cl-dashboard__body">
            <div className="cl-chart">
              <h4>Evolución económica</h4>

              <div className="cl-chart__legend">
                <span>Ingresos</span>
                <span>Gastos</span>
              </div>

              <div className="cl-chart__bars">
                {[
                  { month: "Jul", income: 42, expense: 25 },
                  { month: "Ago", income: 58, expense: 30 },
                  { month: "Sep", income: 50, expense: 28 },
                  { month: "Oct", income: 75, expense: 38 },
                  { month: "Nov", income: 84, expense: 35 },
                  { month: "Dic", income: 96, expense: 42 },
                ].map((item) => (
                  <div
                    className="cl-chart__column"
                    key={item.month}
                  >
                    <div className="cl-chart__pair">
                      <div
                        className="cl-chart__bar cl-chart__bar--income"
                        style={{ height: `${item.income}%` }}
                      />

                      <div
                        className="cl-chart__bar cl-chart__bar--expense"
                        style={{ height: `${item.expense}%` }}
                      />
                    </div>

                    <small>{item.month}</small>
                  </div>
                ))}
              </div>
            </div>

            <div className="cl-collection">
              <h4>Recaudación mensual</h4>

              <div className="cl-collection__ring">
                <div>
                  <strong>85%</strong>
                  <small>Recaudado</small>
                </div>
              </div>

              <p>Una visión clara del estado de las expensas.</p>
            </div>
          </div>
        </div>
      </section>

      {/* FEATURES */}

      <section
        id="funciones"
        className="cl-features cl-container"
      >
        <div className="cl-section-heading">
          <span className="cl-eyebrow">
            TODO EN UN SOLO LUGAR
          </span>

          <h2>
            Más soluciones.
            <span> Menos complicaciones.</span>
          </h2>

          <p>
            Las herramientas que tu comunidad necesita
            para funcionar mejor.
          </p>
        </div>

        <div className="cl-features__grid">
          {features.map((feature) => {
            const Icon = feature.icon;

            return (
              <article
                className="cl-feature"
                key={feature.title}
              >
                <div className="cl-feature__icon">
                  <Icon size={24} />
                </div>

                <h3>{feature.title}</h3>
                <p>{feature.description}</p>
              </article>
            );
          })}
        </div>
      </section>

      {/* PRICING */}

      <section id="planes" className="cl-pricing cl-container">
        <div className="cl-section-heading">
          <span className="cl-eyebrow">PLANES Y PRECIOS</span>

          <h2>
            Una inversión
            <span> en tu comunidad.</span>
          </h2>

          <p>
            Todas las funcionalidades incluidas.
            Elegí según el tamaño de tu consorcio.
          </p>
        </div>

        {cargandoPlanes && (
          <p className="cl-pricing__message" role="status">
            Cargando planes disponibles...
          </p>
        )}

        {errorPlanes && (
          <p className="cl-pricing__message" role="alert">
            {errorPlanes}
          </p>
        )}

        {!cargandoPlanes && !errorPlanes && plans.length === 0 && (
          <p className="cl-pricing__message">
            No hay planes disponibles actualmente.
          </p>
        )}

        <div className="cl-pricing__grid">
          {plans.map((plan) => {
            const Icon = plan.icon;

            return (
              <article
                key={plan.id}
                className={`cl-plan ${
                  plan.featured ? "cl-plan--featured" : ""
                }`}
              >
                {plan.featured && (
                  <div className="cl-plan__recommended">
                    <Layers size={14} />
                    RECOMENDADO
                  </div>
                )}

                <div className="cl-plan__icon">
                  <Icon size={28} />
                </div>

                <h3>{plan.name}</h3>

                <p className="cl-plan__description">
                  {plan.description}
                </p>

                <div className="cl-plan__price">
                  <strong>${formatPrice(plan.price)}</strong>
                  <span>{plan.currency} / mes</span>
                </div>

                <div className="cl-plan__capacity">
                  <Building2 size={20} />

                  <div>
                    <strong>Hasta {plan.units} unidades</strong>
                    <small>Por consorcio</small>
                  </div>
                </div>

                <div className="cl-plan__divider" />

                <ul className="cl-plan__features">
                  {planFeatures.map((feature) => (
                    <li key={feature}>
                      <Check size={17} />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>

                <div className="cl-plan__unit-price">
                  <strong>
                    ${formatPrice(plan.price / plan.units)}
                  </strong>
                  <small>
                    Por unidad al completar la capacidad
                  </small>
                </div>

                <Link
                  to={obtenerRutaConPlan(
  localStorage.getItem("access_token")
    ? "/consorcios/nuevo"
    : "/registro",
  plan.id
)}
                  className={`cl-button cl-plan__button ${
                    plan.featured
                      ? "cl-button--primary"
                      : "cl-button--secondary"
                  }`}
                >
                  Elegir {plan.name}
                  <ArrowRight size={17} />
                </Link>
              </article>
            );
          })}
        </div>

        <div className="cl-pricing__trust">
          <span>
            <Check size={17} />
            Una suscripción por consorcio
          </span>

          <span>
            <Check size={17} />
            Todas las funciones incluidas
          </span>

          <span>
            <Check size={17} />
            Sin cobros individuales por propietario
          </span>
        </div>
      </section>

      {/* FAQ */}

      <section className="cl-faq cl-container">
        <div className="cl-section-heading">
          <span className="cl-eyebrow">
            PREGUNTAS FRECUENTES
          </span>

          <h2>
            Todo lo que
            <span> necesitás saber.</span>
          </h2>
        </div>

        <div className="cl-faq__list">
          {questions.map((item) => (
            <details
              className="cl-faq__item"
              key={item.question}
            >
              <summary>{item.question}</summary>
              <p>{item.answer}</p>
            </details>
          ))}
        </div>
      </section>

      {/* FINAL CTA */}

      <section className="cl-container">
        <div className="cl-final">
          <span className="cl-eyebrow">
            EL FUTURO DE TU COMUNIDAD
          </span>

          <h2>
            Una mejor forma de
            <span> vivir en comunidad.</span>
          </h2>

          <p>
            Organizá tu consorcio con MiniLoop.
          </p>

          <a
            href="#planes"
            className="cl-button cl-button--primary"
          >
            Elegir mi plan
            <ArrowRight size={18} />
          </a>
        </div>
      </section>

      {/* FOOTER */}

      <footer className="cl-footer">
        <div className="cl-container cl-footer__inner">
          <Link to="/" className="cl-brand">
            <span className="cl-brand__symbol">∞</span>
            MINILOOP
          </Link>

          <span>Tu barrio, conectado.</span>

          <span>
            © {new Date().getFullYear()} MiniLoop
          </span>
        </div>
      </footer>
    </main>
  );
}

export default ConsorciosLandingPage;
