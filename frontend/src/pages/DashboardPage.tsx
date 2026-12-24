import AccountAvatar from "../components/ui/AccountAvatar";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  obtenerMiPerfil,
  listarMisPedidos,
  listarMisComercios,
  listarPedidosComercio,
  type Pedido,
} from "../services/api";

import PageContainer from "../components/ui/PageContainer";
import GameMenuCard from "../components/dashboard/GameMenuCard";

import comprar3d from "../assets/dashboard/comprar-3d.webp";
import pedidos3d from "../assets/dashboard/pedidos-3d.webp";
import consorcio3d from "../assets/dashboard/consorcio-3d.webp";
import delivery3d from "../assets/dashboard/delivery-3d.webp";

function DashboardPage() {
  const navigate = useNavigate();

  const [pedidosActivos, setPedidosActivos] =
    useState<Pedido[]>([]);

  const [pedidosComercioActivos, setPedidosComercioActivos] =
    useState(0);

  const [esAdminPlataforma,setEsAdminPlataforma]=useState(false);
  useEffect(()=>{
    let vigente=true;
    obtenerMiPerfil().then(u=>{if(vigente)setEsAdminPlataforma(u.estado==="ACTIVO"&&u.rol_global==="SUPER_ADMIN");}).catch(()=>{});
    return()=>{vigente=false;};
  },[]);

  const [menuAbierto, setMenuAbierto] = useState(false);

  const menuRef = useRef<HTMLDivElement>(null);
  const botonMenuRef = useRef<HTMLButtonElement>(null);

  // PEDIDOS ACTIVOS

  useEffect(() => {
    const cargarPedidosActivos = async () => {
      try {
        const pedidos = await listarMisPedidos();

        const activos = pedidos.filter(
          (pedido) =>
            pedido.estado !== "ENTREGADO" &&
            pedido.estado !== "CANCELADO"
        );

        setPedidosActivos(activos);
      } catch {
        setPedidosActivos([]);
      }
    };

    cargarPedidosActivos();
  }, []);

  // PEDIDOS DE COMERCIOS

  useEffect(() => {
    let activo = true;

    const cargarPedidosComercios = async () => {
      if (document.hidden) return;
      try {
        const comercios = await listarMisComercios();

        const resultados = await Promise.all(
          comercios.map((comercio) =>
            listarPedidosComercio(comercio.id)
          )
        );

        const cantidad = resultados
          .flat()
          .filter(
            (pedido) =>
              pedido.estado === "PENDIENTE" ||
              pedido.estado === "PREPARANDO"
          ).length;

        if (activo) {
          setPedidosComercioActivos(cantidad);
        }
      } catch (error) {
        console.error(
          "Error al cargar pedidos de comercios:",
          error
        );
      }
    };

    cargarPedidosComercios();

    const intervalo = window.setInterval(
      cargarPedidosComercios,
      60000
    );

    return () => {
      activo = false;
      window.clearInterval(intervalo);
    };
  }, []);

  // MENÚ DE USUARIO

  useEffect(() => {
    if (!menuAbierto) return;

    const cerrarAlPresionarFuera = (event: PointerEvent) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target as Node)
      ) {
        setMenuAbierto(false);
      }
    };

    const cerrarConEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuAbierto(false);
        botonMenuRef.current?.focus();
      }
    };

    document.addEventListener(
      "pointerdown",
      cerrarAlPresionarFuera
    );

    document.addEventListener(
      "keydown",
      cerrarConEscape
    );

    return () => {
      document.removeEventListener(
        "pointerdown",
        cerrarAlPresionarFuera
      );

      document.removeEventListener(
        "keydown",
        cerrarConEscape
      );
    };
  }, [menuAbierto]);

  // CERRAR SESIÓN

  const cerrarSesion = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("usuario");

    navigate("/login", { replace: true });
  };

  return (
    <div className="dashboard-page">
      <PageContainer>

        {/* BARRA SUPERIOR */}

        <div className="dashboard-topbar">
          <span className="dashboard-brand">
            MINILOOP
          </span>

          <div
            className="dashboard-user-menu"
            ref={menuRef}
          >
            <button
              ref={botonMenuRef}
              type="button"
              className="dashboard-user-trigger"
              aria-label="Menú de usuario"
              aria-expanded={menuAbierto}
              aria-controls="dashboard-account-menu"
              onClick={() =>
                setMenuAbierto((anterior) => !anterior)
              }
            >
              <AccountAvatar />

              <span className="dashboard-user-label">
                Mi cuenta
              </span>

              <svg
                className={`dashboard-user-chevron ${
                  menuAbierto
                    ? "dashboard-user-chevron--open"
                    : ""
                }`}
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path d="m6 9 6 6 6-6" />
              </svg>
            </button>

            {menuAbierto && (
              <div
                id="dashboard-account-menu"
                className="dashboard-user-dropdown"
              >
                <span className="dashboard-user-dropdown__title">
                  Mi cuenta
                </span>

                <button
                  type="button"
                  className="dashboard-user-option"
                  onClick={() => {
                    setMenuAbierto(false);
                    navigate("/perfil");
                  }}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <circle cx="12" cy="8" r="4" />
                    <path d="M4.5 20c.7-4.2 3.2-6.5 7.5-6.5s6.8 2.3 7.5 6.5" />
                  </svg>

                  Mi perfil
                </button>

                {esAdminPlataforma&&<button type="button" className="dashboard-user-option" onClick={()=>{setMenuAbierto(false);navigate("/admin");}}>Centro de control</button>}
                <div className="dashboard-user-divider" />

                <button
                  type="button"
                  className="dashboard-user-option dashboard-user-option--logout"
                  onClick={cerrarSesion}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M10 4H5.5A1.5 1.5 0 0 0 4 5.5v13A1.5 1.5 0 0 0 5.5 20H10" />
                    <path d="M14 8l4 4-4 4" />
                    <path d="M18 12H9" />
                  </svg>

                  Cerrar sesión
                </button>
              </div>
            )}
          </div>
        </div>

        {/* ENCABEZADO */}

        <header className="dashboard-header">
          <h1 className="dashboard-title">
            Tu barrio, más cerca.
          </h1>

          <p className="dashboard-description">
            Comprá, pedí y conectate con los
            servicios de tu comunidad.
          </p>
        </header>

        {/* ACCIONES PRINCIPALES */}

        <section className="dashboard-section">
          <h2>¿Qué necesitás hoy?</h2>

          <div className="dashboard-grid">
            <GameMenuCard
              title="COMPRAR"
              description="Encontrá productos y comercios cerca"
              badge={pedidosComercioActivos}
              icon={
                <img
                  src={comprar3d}
                  alt=""
                  decoding="async"
                  className="game-menu-card__image"
                />
              }
              variant="blue"
              onClick={() => navigate("/comercios")}
            />

            <GameMenuCard
              title="MIS PEDIDOS"
              description="Revisá y seguí tus compras"
              badge={pedidosActivos.length}
              icon={
                <img
                  src={pedidos3d}
                  alt=""
                  decoding="async"
                  className="game-menu-card__image"
                />
              }
              variant="orange"
              onClick={() => navigate("/mis-pedidos")}
            />

            <GameMenuCard
              title="CONSORCIO"
              description="Información y servicios de tu comunidad"
              icon={
                <img
                  src={consorcio3d}
                  fetchPriority="high"
                  alt=""
                  decoding="async"
                  className="game-menu-card__image"
                />
              }
              variant="green"
              onClick={() => navigate("/consorcios")}
            />

            <GameMenuCard
              title="DELIVERY"
              description="Repartí pedidos y generá ganancias"
              icon={
                <img
                  src={delivery3d}
                  alt=""
                  decoding="async"
                  className="game-menu-card__image"
                />
              }
              variant="purple"
              onClick={() => navigate("/delivery")}
            />
          </div>
        </section>
      </PageContainer>
    </div>
  );
}

export default DashboardPage;
