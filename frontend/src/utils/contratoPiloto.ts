import type { DocumentoPiloto, ReciboPiloto } from "../services/api/contrato-piloto";

function objeto(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function documentoPilotoValido(value: unknown): value is DocumentoPiloto {
  return objeto(value) && typeof value.version === "string" && !!value.version &&
    typeof value.titulo === "string" && !!value.titulo && typeof value.texto === "string" && !!value.texto &&
    typeof value.sha256 === "string" && /^[0-9a-f]{64}$/.test(value.sha256);
}

export function reciboCoincide(value: unknown, consorcioId: number, doc: DocumentoPiloto): value is ReciboPiloto {
  if (!objeto(value) || !documentoPilotoValido(value)) return false;
  const r = value as DocumentoPiloto & Record<string, unknown>;
  return r.piloto === true && r.consorcio_id === consorcioId && typeof r.usuario_id === "number" &&
    Number.isInteger(r.usuario_id) && r.usuario_id > 0 && r.version === doc.version &&
    r.sha256 === doc.sha256 && r.texto === doc.texto && r.titulo === doc.titulo &&
    typeof r.referencia === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(r.referencia) &&
    typeof r.creado_en === "string" && Number.isFinite(Date.parse(r.creado_en));
}

export function textoReciboPiloto(recibo: ReciboPiloto): string {
  return [
    "AURALOVI — Comprobante de aceptación de prueba",
    "DOCUMENTO FICTICIO. No constituye un contrato comercial ni una firma digital.",
    "Referencia: " + recibo.referencia,
    "Consorcio: " + recibo.consorcio_id,
    "Usuario: " + recibo.usuario_id,
    "Fecha registrada (UTC): " + new Date(recibo.creado_en).toISOString(),
    "Versión: " + recibo.version,
    "SHA-256 del texto: " + recibo.sha256,
    "",
    recibo.titulo,
    "",
    recibo.texto,
  ].join("\n");
}
