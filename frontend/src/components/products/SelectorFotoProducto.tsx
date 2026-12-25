import { Camera, ImagePlus, X } from "lucide-react";
import type { Producto } from "../../services/api";
import Button from "../ui/Button";
import FotoProducto from "./FotoProducto";

export default function SelectorFotoProducto({producto, preview, archivo, ocupado, preparando, error, elegir, limpiar, quitar}: {
  producto:Producto|null; preview:string; archivo:File|null; ocupado:boolean; preparando:boolean; error:string;
  elegir:(file:File)=>void; limpiar:()=>void; quitar?:()=>void;
}) {
  return <div className="gestion-foto-bloque">
    <div className="gestion-foto-titulo"><Camera size={20}/><div><strong>Foto del producto</strong><small>Así se verá en el catálogo de tus clientes.</small></div></div>
    <div className="gestion-foto-editor">
      {preview?<div className="ficha-foto ficha-foto--cargada"><img src={preview} alt="Vista previa de la foto seleccionada"/></div>:producto?.foto_version?<FotoProducto comercioId={producto.comercio_id} productoId={producto.id} nombre={producto.nombre} version={producto.foto_version}/>:<div className="ficha-foto gestion-foto-placeholder"><div className="ficha-foto-vacia"><ImagePlus size={36}/><small>Sin foto seleccionada</small></div></div>}
      <div className="gestion-foto-campos">
        {producto?.estado==="INACTIVO"?<small>El producto está inactivo. Solo podés quitar su foto publicada.</small>:<label className="selector-foto">
          <ImagePlus size={20}/><span>{preparando?"Preparando imagen…":archivo||producto?.foto_version?"Cambiar imagen":"Agregar imagen"}</span>
          <input type="file" accept="image/*,.heic,.heif" aria-label="Elegir foto del producto" disabled={ocupado||preparando} onChange={e=>{const f=e.currentTarget.files?.[0];e.currentTarget.value="";if(f)elegir(f);}}/>
        </label>}
        {archivo&&<><small className="gestion-foto-lista">Imagen lista para publicar al guardar.</small><Button type="button" variant="secondary" disabled={ocupado||preparando} onClick={limpiar}><X size={16}/> Descartar selección</Button></>}
        {quitar&&producto?.foto_version&&<Button type="button" variant="secondary" disabled={ocupado||preparando} onClick={quitar}>Quitar foto publicada</Button>}
        <small>Elegí una foto real desde tu cámara o galería. JPG, PNG, WebP o HEIC compatible con tu navegador. Hasta 25 MB; no incluyas datos privados.</small>
        {error&&<><p className="gestion-foto-error" role="alert">{error}</p>{!archivo&&<Button type="button" variant="secondary" disabled={ocupado||preparando} onClick={limpiar}>Continuar sin esta imagen</Button>}</>}
      </div>
    </div>
  </div>;
}
