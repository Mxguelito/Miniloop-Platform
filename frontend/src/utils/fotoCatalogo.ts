const MAX_ORIGINAL = 25 * 1024 * 1024;
const MAX_UPLOAD = 5 * 1024 * 1024;
const FORMATOS = ["image/jpeg", "image/png", "image/webp"];

export function validarArchivoFoto(archivo: Pick<File, "name" | "type" | "size">): void {
  if (!archivo.size || archivo.size > MAX_ORIGINAL) throw new Error("Elegí una foto de hasta 25 MB.");
  if (!FORMATOS.includes(archivo.type) && !/\.(jpe?g|png|webp|heic|heif)$/i.test(archivo.name)
      && !["image/heic", "image/heif"].includes(archivo.type)) {
    throw new Error("Elegí una foto JPG, PNG, WebP o HEIC.");
  }
}

export function dimensionesFoto(ancho: number, alto: number): [number, number] {
  if (!Number.isFinite(ancho) || !Number.isFinite(alto) || ancho < 1 || alto < 1 || ancho * alto > 50_000_000)
    throw new Error("La resolución de la foto es demasiado grande o inválida.");
  const escala = Math.min(1, 720 / Math.max(ancho, alto));
  return [Math.max(1, Math.round(ancho * escala)), Math.max(1, Math.round(alto * escala))];
}

export async function prepararFotoCatalogo(archivo: File): Promise<File> {
  validarArchivoFoto(archivo);
  const url = URL.createObjectURL(archivo);
  try {
    const imagen = new Image();
    imagen.src = url;
    try { await imagen.decode(); }
    catch { throw new Error("No pudimos abrir esta imagen. Si es HEIC, exportala como JPG o elegí una captura del producto."); }
    const [ancho, alto] = dimensionesFoto(imagen.naturalWidth, imagen.naturalHeight);
    if (FORMATOS.includes(archivo.type) && archivo.size <= MAX_UPLOAD
        && imagen.naturalWidth * imagen.naturalHeight <= 16_000_000) return archivo;
    const canvas = document.createElement("canvas");
    canvas.width = ancho; canvas.height = alto;
    const contexto = canvas.getContext("2d");
    if (!contexto) throw new Error("No pudimos preparar la imagen en este navegador.");
    contexto.fillStyle = "#fff"; contexto.fillRect(0, 0, ancho, alto);
    contexto.drawImage(imagen, 0, 0, ancho, alto);
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/jpeg", 0.86));
    if (!blob || blob.size > MAX_UPLOAD) throw new Error("No pudimos reducir la imagen. Elegí una foto más pequeña.");
    return new File([blob], "producto.jpg", { type: "image/jpeg" });
  } finally { URL.revokeObjectURL(url); }
}
