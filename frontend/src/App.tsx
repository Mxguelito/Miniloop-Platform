import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";

import LandingPage from "./pages/LandingPage";
import ProtectedRoute from "./components/ProtectedRoute";
import SuperAdminRoute from "./components/SuperAdminRoute";
import { ActivityShell } from "./components/activity/ActivityCenter";
const LegalCenterPage = lazy(() => import("./pages/legal/LegalCenterPage"));
const DashboardPage = lazy(() => import("./pages/DashboardPage"));
const LoginPage = lazy(() => import("./pages/LoginPage"));
const RegisterPage = lazy(() => import("./pages/RegisterPage"));

const ComerciosPage = lazy(() => import("./pages/comercio/ComerciosPage"));
const ComercioDetallePage = lazy(() => import("./pages/comercio/ComercioDetallePage"));
const PromocionComunitariaPage = lazy(() => import("./pages/comercio/PromocionComunitariaPage"));
const ResumenComercialPage = lazy(() => import("./pages/comercio/ResumenComercialPage"));
const VentasPresencialesPage = lazy(() => import("./pages/comercio/VentasPresencialesPage"));
const MiComercioPage = lazy(() => import("./pages/comercio/MiComercioPage"));
const ProductosComercioPage = lazy(() => import("./pages/comercio/ProductosComercioPage"));
const PedidosComercioPage = lazy(() => import("./pages/comercio/PedidosComercioPage"));
const MisPedidosPage = lazy(() => import("./pages/cliente/MisPedidosPage"));
const PedidoDetallePage = lazy(() => import("./pages/cliente/PedidoDetallePage"));
const PedidoComercioDetallePage = lazy(() => import("./pages/comercio/PedidoComercioDetallePage"));
const CrearConsorcioPage = lazy(() => import("./pages/consorcios/CrearConsorcioPage"));
const ConsorciosPage = lazy(() => import("./pages/consorcios/ConsorciosPage"));
const ConsorcioDetallePage = lazy(() => import("./pages/consorcios/ConsorcioDetallePage"));
const InvitacionesConsorcioPage = lazy(() => import("./pages/consorcios/InvitacionesConsorcioPage"));
const UnirseConsorcioPage = lazy(() => import("./pages/consorcios/UnirseConsorcioPage"));
const MiembrosConsorcioPage = lazy(() => import("./pages/consorcios/MiembrosConsorcioPage"));
const CalendarioPage = lazy(() => import("./pages/consorcios/CalendarioPage"));
const DocumentosPage = lazy(() => import("./pages/consorcios/DocumentosPage"));
const ProyectosComunidadPage = lazy(() => import("./pages/consorcios/ProyectosComunidadPage"));
const SolicitudesPage = lazy(() => import("./pages/consorcios/SolicitudesPage"));
const ComunicadosConsorcioPage = lazy(() => import("./pages/consorcios/ComunicadosConsorcioPage"));
const PerfilPage = lazy(() => import("./pages/usuario/PerfilPage"));
const EditarPerfilPage = lazy(() => import("./pages/usuario/EditarPerfilPage"));
const RegistrarGastoPage = lazy(() => import("./pages/consorcios/RegistrarGastoPage"));
const GastosPage = lazy(() => import("./pages/consorcios/GastosPage"));
const RegistrarIngresoPage = lazy(() => import("./pages/consorcios/RegistrarIngresoPage"));
const IngresosPage = lazy(() => import("./pages/consorcios/IngresosPage"));
const ResumenEconomicoPage = lazy(() => import("./pages/consorcios/ResumenEconomicoPage"));
const UnidadesPage = lazy(() => import("./pages/consorcios/UnidadesPage"));
const GenerarLiquidacionPage = lazy(() => import("./pages/consorcios/GenerarLiquidacionPage"));
const LiquidacionesPage = lazy(() => import("./pages/consorcios/LiquidacionesPage"));
const LiquidacionDetallePage = lazy(() => import("./pages/consorcios/LiquidacionDetallePage"));
const ComerciosComunidadPage = lazy(() => import("./pages/consorcios/ComerciosComunidadPage"));
const CuentasCorrientesPage = lazy(() => import("./pages/consorcios/CuentasCorrientesPage"));
const ExpensasPage = lazy(() => import("./pages/consorcios/ExpensasPage"));
const MisExpensasPage = lazy(() => import("./pages/consorcios/MisExpensasPage"));
const DeliveryPage = lazy(() => import("./pages/delivery/DeliveryPage"));
const ActivarDeliveryPage = lazy(() => import("./pages/delivery/ActivarDeliveryPage"));
const OperacionesAdminPage = lazy(() => import("./pages/admin/OperacionesAdminPage"));
const SoporteAdminPage = lazy(() => import("./pages/admin/SoporteAdminPage"));
const DeliveryAdminPage = lazy(() => import("./pages/admin/DeliveryAdminPage"));
const AdminDashboardPage = lazy(() => import("./pages/admin/AdminDashboardPage"));
const PlatformDirectoryPage = lazy(() => import("./pages/admin/PlatformDirectoryPage"));
const SolicitudesLegalesAdminPage = lazy(() => import("./pages/admin/SolicitudesLegalesAdminPage"));
const AuditoriaAdminPage = lazy(() => import("./pages/admin/AuditoriaAdminPage"));
const ContratosAdminPage = lazy(() => import("./pages/admin/ContratosAdminPage"));
const PropuestaComercialPage = lazy(() => import("./pages/admin/PropuestaComercialPage"));
const ControlPlataformaPage = lazy(() => import("./pages/admin/ControlPlataformaPage"));
const ZonasAdminPage = lazy(() => import("./pages/admin/ZonasAdminPage"));
const ConsorciosLandingPage = lazy(() => import("./pages/ConsorciosLandingPage"));
const MiSuscripcionPage = lazy(() => import("./pages/consorcios/MiSuscripcionPage"));

function App() {
  return (
    <BrowserRouter>
      <ActivityShell>
      <Suspense fallback={<div role="status" style={{ minHeight: "100vh", display: "grid", placeItems: "center", background: "#100c20", color: "#fff" }}>Cargando…</div>}>
      <Routes>
        {/* Públicas */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/legal" element={<LegalCenterPage />} />

        <Route
  path="/soluciones/consorcios"
  element={<ConsorciosLandingPage />}
/>

        <Route path="/login" element={<LoginPage />} />

        <Route path="/registro" element={<RegisterPage />} />

        {/* Privadas */}
        <Route
          path="/app"
          element={
            <ProtectedRoute>
              <DashboardPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/comercios"
          element={
            <ProtectedRoute>
              <ComerciosPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/comercios/:id"
          element={
            <ProtectedRoute>
              <ComercioDetallePage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/mis-comercios/:id"
          element={
            <ProtectedRoute>
              <MiComercioPage />
            </ProtectedRoute>
          }
        />


        <Route
  path="/mis-comercios/:id/productos"
  element={
    <ProtectedRoute>
      <ProductosComercioPage />
    </ProtectedRoute>
  }
/>

<Route path="/mis-comercios/:id/promocion" element={<ProtectedRoute><PromocionComunitariaPage /></ProtectedRoute>} />
<Route path="/mis-comercios/:id/resumen" element={<ProtectedRoute><ResumenComercialPage /></ProtectedRoute>} />
<Route path="/mis-comercios/:id/ventas" element={<ProtectedRoute><VentasPresencialesPage /></ProtectedRoute>} />
<Route
  path="/mis-comercios/:id/pedidos"
  element={
    <ProtectedRoute>
      <PedidosComercioPage />
    </ProtectedRoute>
  }
/>

<Route
  path="/mis-pedidos"
  element={
    <ProtectedRoute>
      <MisPedidosPage />
    </ProtectedRoute>
  }
/>

<Route
  path="/mis-pedidos/:id"
  element={
    <ProtectedRoute>
      <PedidoDetallePage />
    </ProtectedRoute>
  }
/>

<Route
  path="/mis-comercios/:id/pedidos/:pedidoId"
  element={
    <ProtectedRoute>
      <PedidoComercioDetallePage />
    </ProtectedRoute>
  }
/>
<Route
  path="/consorcios/nuevo"
  element={
    <ProtectedRoute>
      <CrearConsorcioPage />
    </ProtectedRoute>
  }
/>
<Route
  path="/consorcios"
  element={
    <ProtectedRoute>
      <ConsorciosPage />
    </ProtectedRoute>
  }
/>

<Route
  path="/consorcios/:id"
  element={
    <ProtectedRoute>
      <ConsorcioDetallePage />
    </ProtectedRoute>
  }
/>

<Route
  path="/consorcios/:id/invitaciones"
  element={
    <ProtectedRoute>
      <InvitacionesConsorcioPage />
    </ProtectedRoute>
  }
/>

<Route
  path="/consorcios/unirse"
  element={
    <ProtectedRoute>
      <UnirseConsorcioPage />
    </ProtectedRoute>
  }
/>
<Route
  path="/consorcios/:id/miembros"
  element={
    <ProtectedRoute>
      <MiembrosConsorcioPage />
    </ProtectedRoute>
  }
/>

<Route path="/consorcios/:id/comercios" element={<ProtectedRoute><ComerciosComunidadPage /></ProtectedRoute>} />
<Route path="/consorcios/:id/cuentas-corrientes" element={<ProtectedRoute><CuentasCorrientesPage /></ProtectedRoute>} />
<Route path="/consorcios/:id/calendario" element={<ProtectedRoute><CalendarioPage /></ProtectedRoute>} />
<Route path="/consorcios/:id/auditoria" element={<ProtectedRoute><AuditoriaAdminPage local /></ProtectedRoute>} />
<Route path="/consorcios/:id/documentos" element={<ProtectedRoute><DocumentosPage /></ProtectedRoute>} />
<Route path="/consorcios/:id/proyectos" element={<ProtectedRoute><ProyectosComunidadPage /></ProtectedRoute>} />
<Route path="/consorcios/:id/proyectos/:pid" element={<ProtectedRoute><ProyectosComunidadPage /></ProtectedRoute>} />
<Route path="/consorcios/:id/solicitudes" element={<ProtectedRoute><SolicitudesPage /></ProtectedRoute>} />
<Route
  path="/consorcios/:id/comunicados"
  element={
    <ProtectedRoute>
      <ComunicadosConsorcioPage />
    </ProtectedRoute>
  }
/>
<Route
  path="/perfil"
  element={
    <ProtectedRoute>
      <PerfilPage />
    </ProtectedRoute>
  }
/>

<Route
  path="/perfil/editar"
  element={
    <ProtectedRoute>
      <EditarPerfilPage />
    </ProtectedRoute>
  }
/>

<Route
  path="/consorcios/:id/gastos/nuevo"
  element={
    <ProtectedRoute>
      <RegistrarGastoPage />
    </ProtectedRoute>
  }
/>
<Route
  path="/consorcios/:id/gastos"
  element={
    <ProtectedRoute>
      <GastosPage />
    </ProtectedRoute>
  }
/>
<Route
  path="/consorcios/:id/ingresos/nuevo"
  element={
    <ProtectedRoute>
      <RegistrarIngresoPage />
    </ProtectedRoute>
  }
/>

<Route
  path="/consorcios/:id/ingresos"
  element={
    <ProtectedRoute>
      <IngresosPage />
    </ProtectedRoute>
  }
/>
<Route
  path="/consorcios/:id/resumen-economico"
  element={
    <ProtectedRoute>
      <ResumenEconomicoPage />
    </ProtectedRoute>
  }
/>

<Route
  path="/consorcios/:id/unidades"
  element={
    <ProtectedRoute>
      <UnidadesPage />
    </ProtectedRoute>
  }
/>
<Route
  path="/consorcios/:id/liquidaciones/nueva"
  element={
    <ProtectedRoute>
      <GenerarLiquidacionPage />
    </ProtectedRoute>
  }
/>

<Route
  path="/consorcios/:id/liquidaciones"
  element={
    <ProtectedRoute>
      <LiquidacionesPage />
    </ProtectedRoute>
  }
/>
<Route
  path="/consorcios/:id/liquidaciones/:liquidacionId"
  element={
    <ProtectedRoute>
      <LiquidacionDetallePage />
    </ProtectedRoute>
  }
/>

<Route
  path="/consorcios/:id/expensas"
  element={
    <ProtectedRoute>
      <ExpensasPage />
    </ProtectedRoute>
  }
/>

<Route
  path="/consorcios/:id/mis-expensas"
  element={
    <ProtectedRoute>
      <MisExpensasPage />
    </ProtectedRoute>
  }
/>

{/* =========================
    DELIVERY
========================= */}

<Route
  path="/delivery"
  element={
    <ProtectedRoute>
      <DeliveryPage />
    </ProtectedRoute>
  }
/>

<Route
  path="/delivery/activar"
  element={
    <ProtectedRoute>
      <ActivarDeliveryPage />
    </ProtectedRoute>
  }
/>

{/* =========================
    ADMIN DELIVERY
========================= */}

<Route
  path="/admin/delivery"
  element={
    <SuperAdminRoute>
      <DeliveryAdminPage />
    </SuperAdminRoute>
  }
/>

{/* =========================
    SUPER ADMIN
========================= */}

<Route path="/admin/solicitudes-legales" element={<SuperAdminRoute><SolicitudesLegalesAdminPage /></SuperAdminRoute>} />
<Route path="/admin/contratos" element={<SuperAdminRoute><ContratosAdminPage /></SuperAdminRoute>} />
<Route path="/admin/propuesta-comercial" element={<SuperAdminRoute><PropuestaComercialPage /></SuperAdminRoute>} />
<Route path="/admin/auditoria" element={<SuperAdminRoute><AuditoriaAdminPage /></SuperAdminRoute>} />
<Route path="/admin/operaciones" element={<SuperAdminRoute><OperacionesAdminPage /></SuperAdminRoute>} />
<Route path="/admin/soporte" element={<SuperAdminRoute><SoporteAdminPage /></SuperAdminRoute>} />
<Route path="/admin/zonas" element={<SuperAdminRoute><ZonasAdminPage /></SuperAdminRoute>} />

<Route path="/admin/gestion/:area" element={<SuperAdminRoute><PlatformDirectoryPage /></SuperAdminRoute>} />
<Route path="/admin/estadisticas" element={<SuperAdminRoute><AdminDashboardPage /></SuperAdminRoute>} />

<Route
  path="/admin"
  element={
    <SuperAdminRoute>
      <ControlPlataformaPage />
    </SuperAdminRoute>
  }
/>

<Route
  path="/consorcios/:id/suscripcion"
  element={
    <ProtectedRoute>
      <MiSuscripcionPage />
    </ProtectedRoute>
  }
/>
      </Routes>
      </Suspense>
    </ActivityShell>
    </BrowserRouter>
  );
}

export default App;

