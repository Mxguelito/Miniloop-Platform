import "../../styles/components/profile.css";
import { Camera, Trash2 } from "lucide-react";
import UserAvatar from "../../components/ui/UserAvatar";
import { cambiarAvatar } from "../../services/api";
import { useEffect, useState } from "react";
import {
  Link,
  useNavigate,
} from "react-router-dom";

import {
  actualizarMiPerfil,
  obtenerMiPerfil,
} from "../../services/api";

import PageContainer from "../../components/ui/PageContainer";
import PageHeader from "../../components/ui/PageHeader";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import FormField from "../../components/ui/FormField";
import LoadingState from "../../components/ui/LoadingState";


function EditarPerfilPage() {
  const navigate = useNavigate();

  const [avatar, setAvatar] = useState<string | null>(null);
  const [nombre, setNombre] = useState("");
  const [email, setEmail] = useState("");

  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");


  // =========================
  // CARGAR PERFIL
  // =========================

  useEffect(() => {

    const cargarPerfil = async () => {
      try {
        setCargando(true);
        setError("");

        const usuario =
          await obtenerMiPerfil();

        setAvatar(usuario.avatar ?? null);
        setNombre(usuario.nombre);
        setEmail(usuario.email);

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


  const actualizarFoto = async (archivo?: File) => {
    setGuardando(true);
    setError("");
    setMensaje("");
    try {
      const usuario = await cambiarAvatar(archivo);
      setAvatar(usuario.avatar ?? null);
      setMensaje(archivo ? "Foto actualizada." : "Foto eliminada.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo actualizar la foto");
    } finally {
      setGuardando(false);
    }
  };

  // =========================
  // GUARDAR
  // =========================

  const guardarCambios = async () => {
    try {
      setError("");

      const nombreLimpio = nombre.trim();
      const emailLimpio = email.trim();

      if (!nombreLimpio || !emailLimpio) {
        setError(
          "Completá el nombre y el correo electrónico."
        );
        return;
      }

      setGuardando(true);

      const usuarioActualizado =
        await actualizarMiPerfil({
          nombre: nombreLimpio,
          email: emailLimpio,
        });

      // Actualizamos también el usuario guardado
      // por el login.
      localStorage.setItem(
        "usuario",
        JSON.stringify(usuarioActualizado)
      );

      navigate("/perfil");

    } catch (err) {

      if (err instanceof Error) {
        setError(err.message);
      }

    } finally {
      setGuardando(false);
    }
  };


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
  // VISTA
  // =========================

  return (
    <PageContainer>

      <section className="profile-edit-page">

        <Link
          className="back-link"
          to="/perfil"
        >
          ← Volver a mi perfil
        </Link>


        <PageHeader
          title="Editar mi perfil"
          description="Actualizá la información de tu cuenta."
        />


        {error && (
          <div className="error-message">
            {error}
          </div>
        )}


        <Card className="profile-edit-card">

          <div className="profile-edit-form">
            <div className="avatar-editor">
              <UserAvatar nombre={nombre} avatar={avatar} size={88} />
              <div className="avatar-editor__info">
                <strong>Foto de perfil</strong>
                <p>JPG, PNG o WebP · Hasta 5 MB</p>
                <div className="avatar-editor__actions">
                  <label className="avatar-editor__upload">
                    <Camera size={16} /> {avatar ? "Cambiar foto" : "Subir foto"}
                    <input type="file" accept="image/jpeg,image/png,image/webp" disabled={guardando}
                      onChange={e => { const archivo = e.target.files?.[0]; e.target.value = ""; if (archivo) void actualizarFoto(archivo); }} />
                  </label>
                  {avatar && <button type="button" className="avatar-editor__remove" disabled={guardando} onClick={() => void actualizarFoto()}><Trash2 size={16} /> Eliminar</button>}
                </div>
                <small>Los cambios de foto se guardan automáticamente.</small>
                {mensaje && <p className="avatar-editor__success" role="status">{mensaje}</p>}
              </div>
            </div>

            <FormField
              label="Nombre"
              placeholder="Tu nombre"
              value={nombre}
              onChange={(e) =>
                setNombre(e.target.value)
              }
              disabled={guardando}
            />


            <FormField
              label="Correo electrónico"
              type="email"
              placeholder="tu@email.com"
              value={email}
              onChange={(e) =>
                setEmail(e.target.value)
              }
              disabled={guardando}
            />


            <div className="profile-edit-actions">

              <Button
                variant="secondary"
                disabled={guardando}
                onClick={() =>
                  navigate("/perfil")
                }
              >
                Cancelar
              </Button>

              <Button
                disabled={guardando}
                onClick={guardarCambios}
              >
                {guardando
                  ? "Guardando..."
                  : "Guardar cambios"}
              </Button>

            </div>

          </div>

        </Card>

      </section>

    </PageContainer>
  );
}


export default EditarPerfilPage;
