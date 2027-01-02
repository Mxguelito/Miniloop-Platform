
import { useState } from "react";
import {
  Link,
  useNavigate,
  useSearchParams,
} from "react-router-dom";

import { crearUsuario } from "../services/api";
import type { Usuario } from "../services/api";
import { obtenerRutaConPlan } from "../utils/plan";

import Card from "../components/ui/Card";
import PageContainer from "../components/ui/PageContainer";
import MarketingBrand from "../components/branding/MarketingBrand";
import FormField from "../components/ui/FormField";

function RegisterPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const plan = searchParams.get("plan");

  const rutaLogin = obtenerRutaConPlan(
    "/login",
    plan
  );

  const [nombre, setNombre] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [usuario, setUsuario] =
    useState<Usuario | null>(null);

  const [error, setError] = useState("");
  const [registrando, setRegistrando] = useState(false);

  // =========================
  // REGISTRAR
  // =========================

  const registrar = async () => {
    try {
      setError("");
      setUsuario(null);

      const nombreLimpio = nombre.trim();
      const emailLimpio = email.trim();

      if (!nombreLimpio || !emailLimpio || !password) {
        setError(
          "Completá todos los campos para continuar."
        );
        return;
      }

      setRegistrando(true);

      const nuevoUsuario = await crearUsuario({
        nombre: nombreLimpio,
        email: emailLimpio,
        password,
      });

      setUsuario(nuevoUsuario);

      setNombre("");
      setEmail("");
      setPassword("");

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo crear la cuenta."
      );
    } finally {
      setRegistrando(false);
    }
  };

  // =========================
  // VISTA
  // =========================

  return (
    <PageContainer className="auth-shell">
      <section className="auth-page auth-page--register">

        <div className="auth-back">
          <Link
            className="back-link"
            to={
              plan
                ? "/soluciones/consorcios#planes"
                : "/"
            }
          >
            {plan
              ? "← Volver a los planes"
              : "← Volver al inicio"}
          </Link>
        </div>

        <div className="auth-brand"><MarketingBrand variant="auth" /></div>

        <Card className="auth-card">

          {!usuario ? (
            <>
              <div className="auth-card__header">

                <h1>Crear cuenta</h1>

                <p>
                  {plan
                    ? "Creá tu cuenta para continuar con la contratación de AURALOVI Consorcios."
                    : "Empezá a disfrutar de todo lo que AURALOVI tiene para vos."}
                </p>

              </div>

              <div className="auth-form">

                <FormField
                  label="Tu nombre"
                  type="text"
                  placeholder="Ej: Víctor"
                  value={nombre}
                  onChange={(e) =>
                    setNombre(e.target.value)
                  }
                  autoComplete="name"
                  disabled={registrando}
                />

                <FormField
                  label="Correo electrónico"
                  type="email"
                  placeholder="nombre@correo.com"
                  value={email}
                  onChange={(e) =>
                    setEmail(e.target.value)
                  }
                  autoComplete="email"
                  disabled={registrando}
                />

                <FormField
                  label="Contraseña"
                  type="password"
                  placeholder="Creá una contraseña"
                  value={password}
                  onChange={(e) =>
                    setPassword(e.target.value)
                  }
                  autoComplete="new-password"
                  disabled={registrando}
                />

                <p className="auth-help"><Link to="/legal" target="_blank" rel="noopener noreferrer">Información de privacidad y condiciones (en revisión)</Link></p>

                {error && (
                  <div className="error-message" role="alert">
                    {error}
                  </div>
                )}

                <button
                  className="
                    ui-button
                    ui-button--primary
                    ui-button--full
                  "
                  type="button"
                  disabled={registrando}
                  onClick={registrar}
                >
                  {registrando
                    ? "Creando cuenta..."
                    : "Crear mi cuenta"}
                </button>

              </div>

              <div className="auth-footer">
                <span>¿Ya tenés una cuenta?</span>

                <Link to={rutaLogin}>
                  Iniciar sesión
                </Link>
              </div>

            </>
          ) : (
            <div className="auth-success">

              <div className="auth-success__icon">
                ✓
              </div>

              <h1>Tu cuenta está lista</h1>

              <p>
                Bienvenido,{" "}
                <strong>{usuario.nombre}</strong>.
              </p>

              <p className="text-secondary">
                {plan
                  ? "Iniciá sesión para continuar con la contratación de tu plan."
                  : "Ya podés iniciar sesión y empezar a usar AURALOVI."}
              </p>

              <button
                className="
                  ui-button
                  ui-button--primary
                  ui-button--full
                "
                onClick={() => navigate(rutaLogin)}
              >
                Iniciar sesión
              </button>

            </div>
          )}

        </Card>

        <p className="auth-help">
          Simple, rápido y cerca de vos.
        </p>

      </section>
    </PageContainer>
  );
}

export default RegisterPage;
