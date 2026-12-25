import { useEffect, useId, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, X } from "lucide-react";
import "../../styles/components/confirmation-dialog.css";

export interface ConfirmationOptions {
  title: string;
  message: string;
  confirmLabel: string;
  detail?: string;
  tone?: "danger" | "normal";
}

export function useConfirmation() {
  const [options, setOptions] = useState<ConfirmationOptions | null>(null);
  const pending = useRef<((accepted: boolean) => void) | null>(null);
  useEffect(() => () => { pending.current?.(false); pending.current = null; }, []);
  function ask(next: ConfirmationOptions): Promise<boolean> {
    if (pending.current) return Promise.resolve(false);
    return new Promise(resolve => { pending.current = resolve; setOptions(next); });
  }
  function answer(accepted: boolean) {
    const resolve = pending.current;
    pending.current = null;
    setOptions(null);
    resolve?.(accepted);
  }
  return { options, ask, answer };
}

export default function ConfirmationDialog({ options, answer }: {
  options: ConfirmationOptions | null;
  answer: (accepted: boolean) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const descId = useId();
  useEffect(() => {
    const node = dialog.current;
    if (!node) return;
    if (options && !node.open) { node.showModal(); cancel.current?.focus(); }
    else if (!options && node.open) node.close();
  }, [options]);
  return <dialog ref={dialog} className="ml-confirm-dialog" aria-labelledby={titleId} aria-describedby={descId}
    onCancel={e => { e.preventDefault(); answer(false); }}>
    {options && <div className="ml-confirm-content" data-tone={options.tone ?? "normal"}>
      <div className="ml-confirm-top"><span className="ml-confirm-icon">{options.tone === "danger" ? <AlertTriangle size={26}/> : <CheckCircle2 size={26}/>}</span>
        <button type="button" className="ml-confirm-close" aria-label="Cerrar confirmación" onClick={() => answer(false)}><X size={21}/></button></div>
      <h2 id={titleId}>{options.title}</h2>
      <p id={descId}>{options.message}</p>
      {options.detail && <p className="ml-confirm-detail">{options.detail}</p>}
      <div className="ml-confirm-actions"><button ref={cancel} type="button" onClick={() => answer(false)}>Volver</button>
        <button type="button" className="ml-confirm-primary" onClick={() => answer(true)}>{options.confirmLabel}</button></div>
    </div>}
  </dialog>;
}
