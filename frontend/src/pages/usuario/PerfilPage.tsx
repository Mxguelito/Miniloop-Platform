import { Pencil, ShieldCheck, ChevronRight, LogOut } from "lucide-react";
import UserAvatar from "../../components/ui/UserAvatar";
import { AccesoVitrina } from "../../components/commerce/VitrinaLogros";
import { useEffect, useState } from "react";
import {
  Link,
  useNavigate,
} from "react-router-dom";

import "../../styles/components/profile.css";
import "../../styles/components/community-requests.css";

import { revocarMisSesiones } from "../../services/api/auth";
import Button from "../../components/ui/Button";

import {
  obtenerMiPerfil,
} from "../../services/api";

import type {
  Usuario,
} from "../../services/api";

import PageContainer from "../../components/ui/PageContainer";
import PageHeader from "../../components/ui/PageHeader";
import Card from "../../components/ui/Card";
import LoadingState from "../../components/ui/LoadingState";
import StatusBadge from "../../components/ui/StatusBadge";


function PerfilPage() {

    const navigate = useNavigate();
  const [usuario, setUsuario] =
    useState<Usuario | null>(null);

  const [cargando, setCargando] =
    useState(true);

  const [error, setError] =
    useState("");


  const [confirmarSalida, setConfirmarSalida] = useState(false);
  const [revocando, setRevocando] = useState(false);
  const [errorSalida, setErrorSalida] = useState("");
  async function cerrarTodas() {
    const token = localStorage.getItem("access_token");
    if (!token || revocando) return;
    setRevocando(true);
    setErrorSalida("");
    try {
      await revocarMisSesiones(token);
      localStorage.removeItem("access_token");
      localStorage.removeItem("usuario");
      navigate("/login", { replace: true });
    } catch (err) {
      setErrorSalida(err instanceof Error ? err.message : "No se pudo confirmar la operación.");
      setRevocando(false);
    }
  }

  // =========================
  // CARGAR PERFIL
  // =========================

  useEffect(() => {

    const cargarPerfil = async () => {
      try {
        setCargando(true);
        setError("");

        const data =
          await obtenerMiPerfil();

        setUsuario(data);

      } catch (err) {

        if (err instanceof Error) {
          setError(err.message);
        }

      } finally {
        setCargando(false);
      }
    };

    cargarPerfil();

  }, []);


  // =========================
  // CARGANDO
  // =========================

  if (cargando) {
    return (
      <PageContainer>
        <LoadingState
          message="Cargando tu perfil..."
        />
      </PageContainer>
    );
  }


  // =========================
  // ERROR
  // =========================

  if (error || !usuario) {
    return (
      <PageContainer>

        <Link
          className="back-link"
          to="/app"
        >
          ← Volver al inicio
        </Link>

        <div className="error-message">
          {error || "No se pudo cargar tu perfil"}
        </div>

      </PageContainer>
    );
  }


  // =========================
  // VISTA
  // =========================

  return (
    <PageContainer>

      <section className="profile-page">

        <Link
          className="back-link"
          to="/app"
        >
          ← Volver al inicio
        </Link>


        <PageHeader
          title="Mi perfil"
          description="Consultá la información de tu cuenta."
        />


        <Card className="profile-card">

          <UserAvatar nombre={usuario.nombre} avatar={usuario.avatar} size={88} />


          <div className="profile-card__header">

            <div>
              <h2>
                {usuario.nombre}
              </h2>

              <p>
                {usuario.email}
              </p>
            </div>

            <StatusBadge
              status={usuario.estado}
            />

          </div>


          <div className="profile-card__details">

            <div className="profile-detail">
              <span>
                Nombre
              </span>

              <strong>
                {usuario.nombre}
              </strong>
            </div>


            <div className="profile-detail">
              <span>
                Correo electrónico
              </span>

              <strong>
                {usuario.email}
              </strong>
            </div>

          </div>

          <div className="profile-card__actions">

  <Button
    onClick={() =>
      navigate("/perfil/editar")
    }
  >
    <Pencil size={17} /> Editar perfil
  </Button>

</div>

        </Card>
        <AccesoVitrina/>
        <Card className="profile-card">
          <div className="profile-card__header">
            <div><h2>Seguridad de tu cuenta</h2><p>Si no reconocés un acceso, podés invalidar las sesiones de todos tus dispositivos.</p></div>
          </div>
          <div className="profile-card__actions">
            {!confirmarSalida ? <Button onClick={() => setConfirmarSalida(true)}><LogOut size={17}/> Cerrar todas mis sesiones</Button> :
            <div className="profile-session-confirmation">
              <p>También se cerrará esta sesión. Tendrás que volver a ingresar en cada dispositivo.</p>
              {errorSalida && <p className="error-message" role="alert">{errorSalida}</p>}
              <Button disabled={revocando} onClick={cerrarTodas}>{revocando ? "Cerrando sesiones…" : "Confirmar cierre de todas las sesiones"}</Button>
              <Button variant="secondary" disabled={revocando} onClick={() => { setConfirmarSalida(false); setErrorSalida(""); }}>Volver</Button>
            </div>}
          </div>
        </Card>
        <Link to="/legal" state={{ returnToProfile: true }} className="account-legal-link account-legal-card">
          <ShieldCheck size={24}/><span><strong>Centro legal y privacidad</strong><small>Condiciones de uso, derechos y ayuda</small></span><ChevronRight size={18}/>
        </Link>
      </section>

    </PageContainer>
  );
}


export default PerfilPage;
