import BrandMark from "../../components/branding/BrandMark";

import { useState } from "react";
import { Link, useParams } from "react-router-dom";

import {
  ArrowLeft,
  UserPlus,
  Users,
  KeyRound,
  Share2,
  UserCheck,
  Copy,
  Check,
  CheckCircle2,
  Plus,
  LoaderCircle,
  ShieldCheck,
} from "lucide-react";

import {
  generarInvitacionConsorcio,
} from "../../services/api";

import type {
  InvitacionConsorcio,
} from "../../services/api";

import PageContainer from "../../components/ui/PageContainer";

function InvitacionesConsorcioPage() {
  const { id } = useParams();

  const [invitacion, setInvitacion] =
    useState<InvitacionConsorcio | null>(null);

  const [generando, setGenerando] =
    useState(false);

  const [copiado, setCopiado] =
    useState(false);

  const [error, setError] =
    useState("");

  // =========================
  // GENERAR INVITACIÓN
  // =========================

  const generarInvitacion = async () => {
    if (generando) return;

    try {
      setError("");
      setCopiado(false);

      const consorcioId = Number(id);

      if (!consorcioId) {
        setError("Consorcio inválido");
        return;
      }

      setGenerando(true);

      const nuevaInvitacion =
        await generarInvitacionConsorcio(
          consorcioId
        );

      setInvitacion(nuevaInvitacion);

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo generar la invitación."
      );
    } finally {
      setGenerando(false);
    }
  };

  // =========================
  // COPIAR CÓDIGO
  // =========================

  const copiarCodigo = async () => {
    if (!invitacion) return;

    try {
      setError("");

      await navigator.clipboard.writeText(
        invitacion.codigo
      );

      setCopiado(true);

    } catch {
      setError(
        "No se pudo copiar el código. Podés seleccionarlo y copiarlo manualmente."
      );
    }
  };

  // =========================
  // VISTA
  // =========================

  return (
    <PageContainer>

      <section className="invitations-hub">

        {/* NAVEGACIÓN */}

        <nav className="invitations-hub__nav">

          <Link
            className="invitations-hub__back"
            to={`/consorcios/${id}`}
          >
            <ArrowLeft size={18} />
            Mi consorcio
          </Link>

          <span className="invitations-hub__brand"><BrandMark /></span>

        </nav>

        {/* ENCABEZADO */}

        <header className="invitations-hub__header">

          <div className="invitations-hub__header-icon">
            <UserPlus size={27} />
          </div>

          <div>
            <h1>Invitaciones</h1>
            <p>Hacé crecer tu comunidad.</p>
          </div>

        </header>

        {error && (
          <div
            className="invitations-hub__error"
            role="alert"
          >
            {error}
          </div>
        )}

        {/* GENERAR INVITACIÓN */}

        {!invitacion ? (

          <article className="invitations-hub__main">

            <div className="invitations-hub__hero-icon">
              <Users size={40} strokeWidth={1.8} />
            </div>

            <span className="invitations-hub__eyebrow">
              TU COMUNIDAD
            </span>

            <h2>Invitá a tus vecinos</h2>

            <p>
              Generá un código de invitación para
              incorporar nuevos miembros a tu consorcio.
            </p>

            <button
              type="button"
              className="invitations-hub__button"
              disabled={generando}
              onClick={generarInvitacion}
            >
              {generando ? (
                <LoaderCircle
                  size={19}
                  className="invitations-hub__spinner"
                />
              ) : (
                <Plus size={19} />
              )}

              {generando
                ? "Generando..."
                : "Generar invitación"}
            </button>

          </article>

        ) : (

          /* INVITACIÓN GENERADA */

          <article className="invitations-hub__main">

            <div className="invitations-hub__hero-icon invitations-hub__hero-icon--success">
              <CheckCircle2 size={40} strokeWidth={1.8} />
            </div>

            <span className="invitations-hub__eyebrow invitations-hub__eyebrow--success">
              INVITACIÓN GENERADA
            </span>

            <h2>¡Tu invitación está lista!</h2>

            <p>
              Compartí este código con la persona
              que querés sumar a tu consorcio.
            </p>

            <div className="invitations-hub__code">

              <span>Código de invitación</span>

              <strong>
                {invitacion.codigo}
              </strong>

              <small>
                Estado: {invitacion.estado}
              </small>

            </div>

            <button
              type="button"
              className="invitations-hub__button"
              onClick={copiarCodigo}
            >
              {copiado
                ? <Check size={19} />
                : <Copy size={19} />}

              {copiado
                ? "Código copiado"
                : "Copiar código"}
            </button>

            <span
              className="invitations-hub__copy-feedback"
              role="status"
            >
              {copiado
                ? "Ya podés compartirlo con tu vecino."
                : ""}
            </span>

          </article>

        )}

        {/* CÓMO FUNCIONA */}

        <section className="invitations-hub__guide">

          <h2>¿Cómo funciona?</h2>

          <div className="invitations-hub__steps">

            <article className="invitations-hub__step">

              <div className="invitations-hub__step-icon">
                <KeyRound size={23} />
              </div>

              <div>
                <h3>1. Generá</h3>
                <p>Creá un código de invitación.</p>
              </div>

            </article>

            <article className="invitations-hub__step">

              <div className="invitations-hub__step-icon">
                <Share2 size={23} />
              </div>

              <div>
                <h3>2. Compartí</h3>
                <p>Enviale el código a tu vecino.</p>
              </div>

            </article>

            <article className="invitations-hub__step">

              <div className="invitations-hub__step-icon">
                <UserCheck size={23} />
              </div>

              <div>
                <h3>3. Conectá</h3>
                <p>
                  Tu vecino podrá unirse utilizando
                  el código.
                </p>
              </div>

            </article>

          </div>

        </section>

        {/* SEGURIDAD */}

        <div className="invitations-hub__security">

          <ShieldCheck size={21} />

          <p>
            Compartí los códigos únicamente con
            personas que quieras incorporar
            a tu comunidad.
          </p>

        </div>

      </section>

    </PageContainer>
  );
}

export default InvitacionesConsorcioPage;
