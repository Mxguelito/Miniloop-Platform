import { useId, useState, useSyncExternalStore } from "react";
import { ChevronDown, Download, Monitor, PlusSquare, Share, Smartphone } from "lucide-react";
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
          {busy ? "Abriendo…" : accepted ? "Confirmado" : "Instalar"}
          {!state.promptEvent && !accepted && !busy && <ChevronDown size={16} aria-hidden="true" />}
        </button>
      </div>
      {accepted && <p className="ml-install__notice" role="status">Confirmaste la instalación. Buscá MiniLoop entre tus aplicaciones.</p>}
      <div id={id} hidden={!guide} className="ml-install__guide">
        <strong>{platform === "ios" ? "Instalá en iPhone o iPad" : platform === "android" ? "Instalá en Android" : "Instalá en tu computadora"}</strong>
        {platform === "ios" ? (
          <>
            <p>Si llegaste desde WhatsApp u otra app, abrí esta página en Safari.</p>
            <ol>
              <li><Share size={20} aria-hidden="true" /><span>Tocá <b>Compartir</b> en el navegador.</span></li>
              <li><PlusSquare size={20} aria-hidden="true" /><span>Elegí <b>Agregar a pantalla de inicio</b>.</span></li>
              <li><Smartphone size={20} aria-hidden="true" /><span>Activá <b>Abrir como app web</b> si aparece y tocá <b>Agregar</b>.</span></li>
            </ol>
          </>
        ) : platform === "android" ? (
          <>
            <p>Abrí esta página en Chrome si estás dentro de otra aplicación.</p>
            <ol>
              <li><Smartphone size={20} aria-hidden="true" /><span>Abrí el menú <b>⋮</b> del navegador.</span></li>
              <li><Download size={20} aria-hidden="true" /><span>Elegí <b>Instalar aplicación</b> o <b>Agregar a pantalla de inicio</b> y confirmá.</span></li>
            </ol>
          </>
        ) : (
          <>
            <p>En Chrome o Edge, usá el menú del navegador si no aparece el instalador automáticamente.</p>
            <ol><li><Monitor size={20} aria-hidden="true" /><span>Buscá <b>Instalar MiniLoop</b> o la opción de instalar esta página como aplicación y confirmá.</span></li></ol>
          </>
        )}
        <p className="ml-install__notice">No necesitás descargar un archivo ni crear otra cuenta.</p>
      </div>
    </aside>
  );
}
