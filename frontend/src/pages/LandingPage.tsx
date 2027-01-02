import BrandMark from "../components/branding/BrandMark";

import { Link } from "react-router-dom";

import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  Store,
  Truck,
  ShieldCheck,
  Wallet,
  TrendingUp,
  LayoutDashboard,
  ReceiptText,
  Users,
  Bell,
  CheckCircle2,
  ChevronRight,
  Layers3,
  Sparkles,
} from "lucide-react";

import AuraloviRun from "../components/minigame/AuraloviRun";
import MarketingBrand from "../components/branding/MarketingBrand";
import InstallApp from "../components/install/InstallApp";

import hero3d from "../assets/landing/auralovi-hero-3d-v2.webp";
import consorcio3d from "../assets/landing/landing-consorcio-3d.webp";
import comercio3d from "../assets/landing/landing-comercio-3d.webp";
import delivery3d from "../assets/landing/landing-delivery-3d.webp";
import ecosystem3d from "../assets/landing/auralovi-ecosystem-3d.webp";

import "../styles/components/landing-premium.css";

const movements = [
  {
    name: "Expensas",
    description: "Recaudación mensual",
    amount: "+ $25.000",
    type: "income",
  },
  {
    name: "Mantenimiento",
    description: "Servicios del edificio",
    amount: "- $8.500",
    type: "expense",
  },
  {
    name: "Otros ingresos",
    description: "Ingresos registrados",
    amount: "+ $12.000",
    type: "income",
  },
];

const solutions = [
  {
    title: "Consorcios",
    description:
      "Administrá expensas, ingresos, gastos y comunicados. Construí una comunidad más organizada y transparente.",
    image: consorcio3d,
    icon: Building2,
    type: "consortium",
    label: "Conocer Consorcios",
    href: "/soluciones/consorcios",
  },
  {
    title: "Comercios",
    description:
      "Descubrí comercios cercanos, encontrá tus productos favoritos y realizá tus pedidos desde un solo lugar.",
    image: comercio3d,
    icon: Store,
    type: "commerce",
    label: "Explorar comercios",
    href: "/registro",
  },
  {
    title: "Delivery",
    description:
      "Una nueva forma de conectar comercios, personas y entregas dentro de tu barrio.",
    image: delivery3d,
    icon: Truck,
    type: "delivery",
    label: "Próximamente",
    href: null,
  },
];



function EnergyBeam() {
  return (
    <div className="mlp-energy" aria-hidden="true">
      <div className="mlp-energy__ambient" />
      <div className="mlp-energy__beam" />
      <div className="mlp-energy__core" />
      <div className="mlp-energy__impact" />
      <div className="mlp-energy__orbit mlp-energy__orbit--one" />
      <div className="mlp-energy__orbit mlp-energy__orbit--two" />

      {Array.from({ length: 18 }, (_, index) => (
        <span
          key={index}
          className="mlp-energy__particle"
          style={{
            left: `${30 + ((index * 17) % 40)}%`,
            top: `${(index * 23) % 85}%`,
            animationDelay: `${index * 0.37}s`,
            animationDuration: `${3 + (index % 4)}s`,
          }}
        />
      ))}
    </div>
  );
}

function DashboardPreview() {
  const bars = [24, 43, 31, 65, 48, 85, 68, 94];

  return (
    <div className="mlp-showcase">

      <EnergyBeam />

      <div className="mlp-floating mlp-floating--security">
        <div className="mlp-floating__icon">
          <ShieldCheck size={21} />
        </div>
        <div>
          <strong>Transparencia</strong>
          <span>Información compartida</span>
        </div>
      </div>

      <div className="mlp-preview">

        <div className="mlp-preview__browser">
          <div className="mlp-preview__dots">
            <span />
            <span />
            <span />
          </div>
          <span>AURALOVI / Consorcios</span>
          <ShieldCheck size={13} />
        </div>

        <div className="mlp-preview__body">

          <aside className="mlp-preview__sidebar" aria-hidden="true">
            <img src="/auralovi-symbol-white.svg" alt="" fetchPriority="high" decoding="async" />

            <span className="mlp-preview__nav-active">
              <LayoutDashboard size={18} />
            </span>

            <span><Wallet size={18} /></span>
            <span><ReceiptText size={18} /></span>
            <span><Users size={18} /></span>
            <span><Bell size={18} /></span>
          </aside>

          <div className="mlp-preview__content">

            <div className="mlp-preview__heading">
              <div>
                <small>ADMINISTRACIÓN</small>
                <h2>Resumen económico</h2>
              </div>
              <span className="mlp-preview__demo">Demo</span>
            </div>

            <div className="mlp-preview__metrics">

              <div className="mlp-metric">
                <span>Ingresos</span>
                <strong>$216.500</strong>
                <small className="mlp-positive">
                  <TrendingUp size={12} />
                  Ingresos registrados
                </small>
              </div>

              <div className="mlp-metric">
                <span>Gastos</span>
                <strong>$40.000</strong>
                <small>Movimientos del período</small>
              </div>

              <div className="mlp-metric mlp-metric--balance">
                <span>Saldo disponible</span>
                <strong>$176.500</strong>
                <small>Balance económico</small>
              </div>

            </div>

            <div className="mlp-preview__charts">

              <div className="mlp-chart">
                <div className="mlp-chart__heading">
                  <strong>Evolución económica</strong>
                  <TrendingUp size={15} />
                </div>

                <div className="mlp-chart__bars" aria-hidden="true">
                  {bars.map((height, index) => (
                    <div className="mlp-chart__group" key={index}>
                      <span style={{ height: `${height}%` }} />
                      <span style={{ height: `${height * 0.42}%` }} />
                    </div>
                  ))}
                </div>

                <div className="mlp-chart__legend">
                  <span>Ingresos</span>
                  <span>Gastos</span>
                </div>
              </div>

              <div className="mlp-chart mlp-chart--collection">
                <strong>Recaudación</strong>

                <div className="mlp-ring">
                  <div>
                    <strong>26%</strong>
                    <span>Recaudado</span>
                  </div>
                </div>

                <small>Seguimiento mensual</small>
              </div>

            </div>

            <div className="mlp-preview__movements">

              <div className="mlp-chart__heading">
                <strong>Últimos movimientos</strong>
                <ChevronRight size={15} />
              </div>

              {movements.map((movement) => (
                <div className="mlp-movement" key={movement.name}>
                  <div className="mlp-movement__icon">
                    <ReceiptText size={14} />
                  </div>

                  <div className="mlp-movement__description">
                    <strong>{movement.name}</strong>
                    <small>{movement.description}</small>
                  </div>

                  <span
                    className={
                      movement.type === "income"
                        ? "mlp-positive"
                        : "mlp-negative"
                    }
                  >
                    {movement.amount}
                  </span>
                </div>
              ))}

            </div>

          </div>
        </div>
      </div>

      <div className="mlp-floating mlp-floating--community">
        <div className="mlp-floating__icon">
          <Users size={20} />
        </div>
        <div>
          <strong>Comunidad conectada</strong>
          <span>Todo en un solo lugar</span>
        </div>
      </div>

      <p className="mlp-showcase__caption">
        Vista ilustrativa · Datos de demostración
      </p>

    </div>
  );
}

function LandingPage() {
  const tieneSesion = Boolean(localStorage.getItem("access_token"));
  return (
    <main className="mlp" id="inicio">

      {/* NAVBAR */}

      <header className="mlp-navbar">
        <div className="mlp-container mlp-navbar__inner">

          <MarketingBrand />

          <nav className="mlp-navbar__links" aria-label="Navegación principal">
            <a href="#soluciones">Soluciones</a>
            <a href="#consorcios">Consorcios</a>
            <a href="#nosotros">Nosotros</a>
          </nav>

          <div className="mlp-navbar__actions">
            <Link to="/login" className="mlp-login">
              {tieneSesion ? "Cambiar cuenta" : "Iniciar sesión"}
            </Link>

            <Link to={tieneSesion ? "/app" : "/registro"} className="mlp-button mlp-button--small">
              {tieneSesion ? "Mi cuenta" : "Crear cuenta"}
              <ArrowUpRight size={15} />
            </Link>
          </div>

        </div>
      </header>

      {/* HERO */}

      <section className="mlp-hero">

        <div className="mlp-hero__grid-background" aria-hidden="true" />

        <div className="mlp-container mlp-hero__inner">

          <div className="mlp-hero__content">

            <div className="mlp-eyebrow">
              <span className="mlp-live-dot" />
              TU BARRIO, CONECTADO
            </div>

            <h1>
              Tu mundo.
              <br />
              Más cerca.
              <br />
              <span>Más simple.</span>
            </h1>

            <p className="mlp-hero__description">
              Una plataforma que conecta personas, comercios
              y comunidades para transformar la forma
              en que vivimos nuestro día a día.
            </p>

            <div className="mlp-hero__actions">

              <Link to={tieneSesion ? "/app" : "/registro"} className="mlp-button">
                {tieneSesion ? "Ir a mi cuenta" : "Empezar ahora"}
                <ArrowRight size={18} />
              </Link>

              <a href="#soluciones" className="mlp-button mlp-button--outline">
                Explorar soluciones
              </a>

            </div>

            <InstallApp />

            <div className="mlp-hero__trust">
              <CheckCircle2 size={16} />
              Simple. Cercano. Todo conectado.
            </div>

          </div>

          <DashboardPreview />

        </div>

      </section>

      {/* CAPACIDADES */}

      <section className="mlp-capabilities">
        <div className="mlp-container mlp-capabilities__inner">

          <div>
            <ShieldCheck />
            <span>Transparencia económica</span>
          </div>

          <div>
            <Layers3 />
            <span>Plataforma integrada</span>
          </div>

          <div>
            <Users />
            <span>Comunidades conectadas</span>
          </div>

        </div>
      </section>

      {/* SOLUCIONES */}

      <section id="soluciones" className="mlp-section">

        <div className="mlp-container">

          <div className="mlp-section__heading">
            <span className="mlp-kicker">EL ECOSISTEMA AURALOVI</span>

            <h2>
              Una plataforma.
              <br />
              <span>Un mundo de posibilidades.</span>
            </h2>

            <p>
              Soluciones diseñadas para las necesidades reales
              de tu comunidad.
            </p>
          </div>

          <div className="mlp-solutions">

            {solutions.map((solution) => {
              const Icon = solution.icon;

              return (
                <article
                  className={`mlp-solution mlp-solution--${solution.type}`}
                  key={solution.title}
                >

                  <div className="mlp-solution__visual">

                    <div className="mlp-solution__glow" />

                    <div className="mlp-solution__icon">
                      <Icon size={22} />
                    </div>

                    <img
                      src={solution.image}
                      alt=""
                      loading="lazy"
                      decoding="async"
                    />

                  </div>

                  <div className="mlp-solution__content">
                    <h3>{solution.title}</h3>

                    <p>{solution.description}</p>

                    {solution.href === "#consorcios" ? (
                      <a href={solution.href} className="mlp-text-link">
                        {solution.label}
                        <ArrowRight size={17} />
                      </a>
                    ) : solution.href ? (
                      <Link to={solution.href} className="mlp-text-link">
                        {solution.label}
                        <ArrowRight size={17} />
                      </Link>
                    ) : (
                      <span className="mlp-coming-soon">
                        {solution.label}
                      </span>
                    )}
                  </div>

                </article>
              );
            })}

          </div>

        </div>

      </section>

      {/* CONSORCIOS */}

      <section id="consorcios" className="mlp-section mlp-consortium">

        <div className="mlp-container mlp-consortium__inner">

          <div className="mlp-consortium__visual">

            <div className="mlp-consortium__orbit" />

            <img
              src={consorcio3d}
              alt="Edificio del ecosistema AURALOVI"
              loading="lazy"
              decoding="async"
            />

            <div className="mlp-consortium__tag">
              <ShieldCheck size={20} />
              Administración transparente
            </div>

          </div>

          <div className="mlp-consortium__content">

            <span className="mlp-kicker auralovi-module-label">
              <BrandMark /> <span>Consorcios</span>
            </span>

            <h2>
              Tu comunidad.
              <br />
              <span>En mejores manos.</span>
            </h2>

            <p>
              Centralizá la administración de tu consorcio
              y brindá a los vecinos acceso a la información
              que realmente importa.
            </p>

            <div className="mlp-benefits">

              <div>
                <Wallet />
                <span>
                  <strong>Control económico</strong>
                  <small>Ingresos, gastos y balances.</small>
                </span>
              </div>

              <div>
                <ReceiptText />
                <span>
                  <strong>Gestión de expensas</strong>
                  <small>Liquidaciones y seguimiento de pagos.</small>
                </span>
              </div>

              <div>
                <ShieldCheck />
                <span>
                  <strong>Transparencia para todos</strong>
                  <small>Comprobantes e información compartida.</small>
                </span>
              </div>

              <div>
                <Bell />
                <span>
                  <strong>Comunicación centralizada</strong>
                  <small>Comunicados para toda la comunidad.</small>
                </span>
              </div>

            </div>

           <Link to="/soluciones/consorcios" className="mlp-button">
  Empezar con AURALOVI
  <ArrowRight size={18} />
</Link>

          </div>

        </div>

      </section>

      {/* CONCEPTO */}

      <section id="nosotros" className="mlp-section">

        <div className="mlp-container mlp-ecosystem">

          <div className="mlp-ecosystem__content">

            <span className="mlp-kicker">
              DISEÑADO PARA CONECTAR
            </span>

            <h2>
              Menos complicaciones.
              <br />
              <span>Más conexiones.</span>
            </h2>

            <p>
              Creemos en la tecnología que acerca a las personas,
              simplifica las tareas cotidianas y fortalece
              las comunidades.
            </p>

            <img
              className="mlp-ecosystem__brand"
              src="/auralovi-symbol-white.svg"
              alt=""
              loading="lazy"
            />

          </div>

          <img
            className="mlp-ecosystem__image"
            src={ecosystem3d}
            alt="Personas, comercios y comunidades conectados"
            loading="lazy"
            decoding="async"
          />

        </div>

      </section>

      {/* MINIJUEGO */}

      <section className="mlp-section mlp-game">

        <div className="mlp-container">

          <div className="mlp-game__surface">

            <AuraloviRun />

          </div>

        </div>

      </section>

      {/* CTA FINAL */}

      <section className="mlp-section mlp-final">

        <div className="mlp-container mlp-final__inner">

          <div className="mlp-final__glow" />

          <img
            src={hero3d}
            className="mlp-final__image"
            alt=""
            loading="lazy"
            decoding="async"
          />

          <div className="mlp-final__content">

            <div className="mlp-eyebrow">
              <Sparkles size={15} />
              EL FUTURO EMPIEZA CERCA
            </div>

            <h2>
              Todo empieza
              <br />
              con una conexión.
            </h2>

            <p>
              Sumate a AURALOVI y descubrí una nueva
              forma de vivir tu barrio.
            </p>

            <div className="mlp-hero__actions">

              <Link to={tieneSesion ? "/app" : "/registro"} className="mlp-button">
                {tieneSesion ? "Ir a mi cuenta" : "Crear mi cuenta"}
                <ArrowRight size={18} />
              </Link>

              {!tieneSesion && <Link to="/login" className="mlp-button mlp-button--outline">
                Iniciar sesión
              </Link>}

            </div>

          </div>

        </div>

      </section>

      {/* FOOTER */}

      <footer className="mlp-footer">

        <div className="mlp-container mlp-footer__inner">

          <div>
            <MarketingBrand />
            <p>Tu barrio, conectado.</p>
          </div>

          <nav aria-label="Navegación del pie de página">
            <a href="#soluciones">Soluciones</a>
            <a href="#consorcios">Consorcios</a>
            <Link to={tieneSesion ? "/app" : "/login"}>Mi cuenta</Link>
            <Link to="/legal">Centro legal y de ayuda (en revisión)</Link>
          </nav>

          <small>
            © {new Date().getFullYear()} AURALOVI
          </small>

        </div>

      </footer>

    </main>
  );
}

export default LandingPage;

