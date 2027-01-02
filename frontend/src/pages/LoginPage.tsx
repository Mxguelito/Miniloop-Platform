
import "../styles/components/login-progress.css";
import { LoaderCircle } from "lucide-react";
import { useState } from "react";
import type { FormEvent } from "react";

import {
  Link,
  useNavigate,
  useSearchParams,
} from "react-router-dom";

import { loginUsuario } from "../services/api";
import { obtenerRutaConPlan } from "../utils/plan";

import FormField from "../components/ui/FormField";
import Card from "../components/ui/Card";
import PageContainer from "../components/ui/PageContainer";
import MarketingBrand from "../components/branding/MarketingBrand";

function LoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const plan = searchParams.get("plan");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mostrarMfa, setMostrarMfa] = useState(false);
  const [codigoMfa, setCodigoMfa] = useState("");
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);

  // =========================
  // INICIAR SESIÓN
  // =========================

  const ingresar = async (event?: FormEvent) => {
    event?.preventDefault();
    if (cargando) return;

    try {
      setError("");

      const emailLimpio = email.trim();

      if (!emailLimpio || !password) {
        setError(
          "Completá tu correo y contraseña para continuar."
        );
        return;
      }

      setCargando(true);

      const respuesta = await loginUsuario({
        email: emailLimpio,
        password,
        ...(codigoMfa ? { codigo_mfa: codigoMfa } : {}),
      });

      localStorage.setItem(
        "access_token",
        respuesta.access_token
      );

      localStorage.setItem(
        "usuario",
        JSON.stringify(respuesta.usuario)
      );

      // CONTRATACIÓN DE CONSORCIO

      if (plan) {
        navigate(
          obtenerRutaConPlan(
            "/consorcios/nuevo",
            plan
          ),
          { replace: true }
        );

        return;
      }

      // INGRESO NORMAL

      navigate("/app", { replace: true });

    } catch (err) {
      if (err instanceof Error && /código de autenticación/i.test(err.message)) {
        setMostrarMfa(true);
        setCodigoMfa("");
      }
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo iniciar sesión."
      );
    } finally {
      setCargando(false);
    }
  };

  // =========================
  // VISTA
  // =========================

  return (
    <PageContainer className="auth-shell">
      <section className="auth-page">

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

          <div className="auth-card__header">

            <h1>Iniciar sesión</h1>

            <p>
              {plan
                ? "Ingresá a tu cuenta para continuar con la contratación de AURALOVI Consorcios."
                : "Ingresá a AURALOVI y encontrá todo lo que necesitás cerca tuyo."}
            </p>

          </div>

          <form
            className="auth-form"
            onSubmit={ingresar}
            aria-busy={cargando}
          >

            <FormField
              label="Correo electrónico"
              type="email"
              placeholder="nombre@correo.com"
              value={email}
              onChange={(e) =>
                setEmail(e.target.value)
              }
              autoComplete="email"
              disabled={cargando}
            />

            <FormField
              label="Contraseña"
              type="password"
              placeholder="Ingresá tu contraseña"
              value={password}
              onChange={(e) =>
                setPassword(e.target.value)
              }
              autoComplete="current-password"
              disabled={cargando}
            />

            {mostrarMfa ? (
              <div className="form-field">
                <label className="form-field__label" htmlFor="login-mfa">Código de autenticación</label>
                <input id="login-mfa" className="form-field__input" type="text" inputMode="numeric"
                  autoComplete="one-time-code" maxLength={6} pattern="[0-9]{6}" value={codigoMfa}
                  onChange={(e) => setCodigoMfa(e.target.value.replace(/[^0-9]/g, ""))}
                  disabled={cargando} placeholder="6 dígitos" />
                <small>Usá el código de tu aplicación de autenticación.</small>
              </div>
            ) : (
              <button type="button" className="login-mfa-toggle" disabled={cargando}
                onClick={() => setMostrarMfa(true)}>Usar código de autenticación</button>
            )}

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
              type="submit"
              disabled={cargando}
            >
              {cargando
                ? <><LoaderCircle className="login-progress-spinner" size={19} aria-hidden="true"/> Ingresando...</>
                : "Ingresar"}
            </button>

            {cargando && <div className="login-progress" role="status"><span className="login-progress-track"><i/></span><strong>Conectando con AURALOVI</strong><small>Estamos verificando tu cuenta. Esto puede demorar unos segundos.</small></div>}
          </form>

          <div className="auth-footer">

            <span>
              ¿Todavía no tenés una cuenta?
            </span>

            <Link
              to={obtenerRutaConPlan("/registro", plan)}
            >
              Crear cuenta
            </Link>

          </div>

        </Card>

        <p className="auth-help">
          Simple, rápido y cerca de vos.
        </p>

      </section>
    </PageContainer>
  );
}

export default LoginPage;
