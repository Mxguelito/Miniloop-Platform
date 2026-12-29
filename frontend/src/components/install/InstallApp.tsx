import { useId, useState, useSyncExternalStore } from "react";
import { ChevronDown, CheckCircle2, Download, Ellipsis, EllipsisVertical, Monitor, PlusSquare, Share, Smartphone } from "lucide-react";
import { installPlatform, installedDisplayMode, type InstallPromptEvent } from "../../utils/pwaInstall";
import "../../styles/components/install-app.css";

const standalone = window.matchMedia("(display-mode: standalone)");
const iosNavigator = navigator as Navigator & { standalone?: boolean };
let installed = installedDisplayMode(standalone.matches, iosNavigator.standalone);
let promptEvent: InstallPromptEvent | null = null;
const listeners = new Set<() => void>();
let snapshot: { installed: boolean; promptEvent: InstallPromptEvent | null } = { installed, promptEvent };

function publish() {
  snapshot = { installed, promptEvent };
  listeners.forEach(listener => listener());
}

// Register before React mounts, including when navigating directly to a protected route.
window.addEventListener("beforeinstallprompt", event => {
  event.preventDefault();
  if (!installed) {
    promptEvent = event as InstallPromptEvent;
    publish();
  }
});
window.addEventListener("appinstalled", () => {
  installed = true;
  promptEvent = null;
  publish();
});
standalone.addEventListener("change", () => {
  installed = installedDisplayMode(standalone.matches, iosNavigator.standalone);
  if (installed) promptEvent = null;
  publish();
});

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export default function InstallApp() {
  const state = useSyncExternalStore(subscribe, () => snapshot);
  const [guide, setGuide] = useState(false);
  const [busy, setBusy] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const id = useId();
  const platform = installPlatform(navigator.userAgent, navigator.platform, navigator.maxTouchPoints);

  if (state.installed) return null;

  async function install() {
    const event = promptEvent;
    if (!event) {
      setGuide(value => !value);
      return;
    }

    // A browser install prompt is single-use and must be invoked by a user gesture.
    promptEvent = null;
    publish();
    setBusy(true);
    try {
      await event.prompt();
      const choice = await event.userChoice;
      setAccepted(choice.outcome === "accepted");
      setGuide(choice.outcome !== "accepted");
    } catch {
      setGuide(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <aside className="ml-install" aria-label="Instalar MiniLoop">
      <div className="ml-install__row">
        <img className="ml-install__icon" src="/miniloop-app-192.png" alt="" width={56} height={56} />
        <div className="ml-install__copy">
          <strong>MiniLoop en tu dispositivo</strong>
          <span>Abrilo desde tu pantalla de inicio.</span>
        </div>
        <button type="button" className="ml-install__button" onClick={install}
          disabled={busy || accepted} aria-expanded={guide} aria-controls={id}>
          <Download size={19} aria-hidden="true" />
          {busy ? "Abriendo…" : accepted ? "Confirmado" : state.promptEvent ? "Instalar MiniLoop" : guide ? "Ocultar guía" : "Cómo instalar"}
          {!state.promptEvent && !accepted && !busy && <ChevronDown className="ml-install__chevron" size={16} aria-hidden="true" />}
        </button>
      </div>
      {accepted && <p className="ml-install__notice" role="status">Confirmaste la instalación. Buscá MiniLoop entre tus aplicaciones.</p>}
      <div id={id} hidden={!guide} className="ml-install__guide">
        <div className="ml-install__guide-heading">
          <span className="ml-install__device" aria-hidden="true">
            {platform === "desktop" ? <Monitor size={23} /> : <Smartphone size={23} />}
          </span>
          <div>
            <strong>{platform === "ios" ? "Instalá en iPhone o iPad" : platform === "android" ? "Instalá en Android" : "Instalá en tu computadora"}</strong>
            <span>{platform === "ios" ? "Abrí MiniLoop en Safari." : platform === "android" ? "Abrí MiniLoop en Chrome." : "Abrí MiniLoop en Chrome o Edge."}</span>
          </div>
        </div>
        {platform === "ios" ? (
          <ol className="ml-install__steps" role="list">
            <li>
              <span className="ml-install__step-icon"><Share size={24} aria-hidden="true" /></span>
              <div><strong>Compartir</strong><span>Tocá el botón de compartir. Si no lo ves, abrí el menú de la página (···).</span></div>
            </li>
            <li>
              <span className="ml-install__step-icon"><PlusSquare size={24} aria-hidden="true" /></span>
              <div><strong>Agregar a pantalla de inicio</strong><span>Buscá esta opción en el menú de compartir. Si no aparece, entrá en Editar acciones.</span></div>
            </li>
            <li>
              <span className="ml-install__step-icon"><CheckCircle2 size={24} aria-hidden="true" /></span>
              <div><strong>Confirmá con Agregar</strong><span>Activá Abrir como app web si aparece esa opción.</span></div>
            </li>
          </ol>
        ) : platform === "android" ? (
          <ol className="ml-install__steps" role="list">
            <li><span className="ml-install__step-icon"><EllipsisVertical size={24} aria-hidden="true" /></span><div><strong>Abrí el menú ⋮</strong><span>Está junto a la barra de direcciones.</span></div></li>
            <li><span className="ml-install__step-icon"><Download size={24} aria-hidden="true" /></span><div><strong>Instalar aplicación</strong><span>O elegí Agregar a pantalla de inicio.</span></div></li>
            <li><span className="ml-install__step-icon"><CheckCircle2 size={24} aria-hidden="true" /></span><div><strong>Confirmá</strong><span>Si el navegador ofrece esa opción, aceptá la instalación.</span></div></li>
          </ol>
        ) : (
          <ol className="ml-install__steps" role="list">
            <li><span className="ml-install__step-icon"><Ellipsis size={24} aria-hidden="true" /></span><div><strong>Abrí el menú del navegador</strong><span>Buscá la opción de instalar aplicaciones.</span></div></li>
            <li><span className="ml-install__step-icon"><Download size={24} aria-hidden="true" /></span><div><strong>Instalar MiniLoop</strong><span>Elegí instalar esta página como aplicación, si está disponible.</span></div></li>
            <li><span className="ml-install__step-icon"><CheckCircle2 size={24} aria-hidden="true" /></span><div><strong>Confirmá</strong><span>Aceptá en el diálogo del navegador.</span></div></li>
          </ol>
        )}
        <div className="ml-install__result">
          <img src="/miniloop-app-192.png" alt="" width={40} height={40} loading="lazy" />
          <div><strong>Al terminar</strong><span>Buscá MiniLoop {platform === "desktop" ? "entre tus aplicaciones." : "en tu pantalla de inicio."}</span></div>
        </div>
      </div>
    </aside>
  );
}
