import {useEffect,useState} from "react";
import {Camera, Check, ImagePlus, X} from "lucide-react";
import type {Comercio} from "../../services/api";
import {cambiarFotoComercio} from "../../services/api/commerce";
import {prepararFotoCatalogo} from "../../utils/fotoCatalogo";
import FotoComercio from "./FotoComercio";

export default function EditarFotoComercio({comercio,disabled,onBusy,onChange}:{
  comercio:Comercio;disabled:boolean;onBusy:(busy:boolean)=>void;onChange:(c:Comercio)=>void;
}){
  const [abierto,setAbierto]=useState(false);
  const [archivo,setArchivo]=useState<File|null>(null);
  const [preview,setPreview]=useState("");
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [aviso,setAviso]=useState("");
  useEffect(()=>{
    if(!archivo){setPreview("");return;}
    const url=URL.createObjectURL(archivo);setPreview(url);
    return()=>URL.revokeObjectURL(url);
  },[archivo]);
  const bloquear=disabled||busy;
  const publicable=comercio.estado==="ACTIVO"&&comercio.zona_id!==null;
  async function elegir(file:File){
    setError("");setAviso("");setArchivo(null);setBusy(true);onBusy(true);
    try{setArchivo(await prepararFotoCatalogo(file));}
    catch(e){setError(e instanceof Error?e.message:"No pudimos preparar la imagen.");}
    finally{setBusy(false);onBusy(false);}
  }
  async function guardar(quitar=false){
    if(bloquear||(!quitar&&(!archivo||!publicable)))return;
    if(quitar&&!window.confirm("¿Quitar la foto pública y volver al diseño 3D?"))return;
    setBusy(true);onBusy(true);setError("");setAviso("");
    try{
      const c=await cambiarFotoComercio(comercio.id,quitar?undefined:archivo!);
      onChange(c);setArchivo(null);setAbierto(false);
      setAviso(quitar?"Volviste al perfil 3D.":"Foto de perfil actualizada.");
    }catch(e){setError(e instanceof Error?e.message:"No pudimos actualizar la foto.")}
    finally{setBusy(false);onBusy(false);}
  }
  return <section className="merchant-console-panel shop-profile-editor">
    <div className="shop-profile-heading"><Camera size={22}/><div><h2>Identidad de tu comercio</h2><p>La imagen que verán tus clientes en el Mercado.</p></div>
      {!abierto&&<button className="commerce-action commerce-action--outline" disabled={disabled||(!comercio.foto_perfil_version&&!publicable)} onClick={()=>{setAbierto(true);setAviso("");}}><ImagePlus size={17}/> {comercio.foto_perfil_version?"Cambiar foto":"Agregar foto"}</button>}
    </div>
    {aviso&&<p role="status" className="merchant-console-success">{aviso}</p>}
    {abierto&&<div className="shop-profile-content">
      <FotoComercio id={comercio.id} nombre={comercio.nombre} categoria={comercio.categoria} version={comercio.foto_perfil_version} preview={preview} large/>
      <div className="shop-profile-controls">
        {publicable&&<label className="commerce-action shop-profile-picker"><ImagePlus size={18}/>{busy?"Procesando…":"Elegir imagen"}<input type="file" aria-label="Elegir foto de perfil del comercio" accept="image/*,.heic,.heif" disabled={bloquear} onChange={e=>{const f=e.currentTarget.files?.[0];e.currentTarget.value="";if(f)void elegir(f);}}/></label>}
        <small>Usá el logo o una foto real de tu local. Evitá datos personales. JPG, PNG, WebP o HEIC compatible. Hasta 25 MB.</small>
        {!publicable&&<small>El comercio necesita una zona activa para publicar su foto.</small>}
        {error&&<p role="alert" className="merchant-console-error">{error}</p>}
        {archivo&&<button className="commerce-action" disabled={bloquear} onClick={()=>void guardar()}><Check size={17}/> Guardar foto</button>}
        {comercio.foto_perfil_version&&<button className="commerce-action commerce-action--outline" disabled={bloquear} onClick={()=>void guardar(true)}>Volver al perfil 3D</button>}
        <button className="commerce-action commerce-action--outline" disabled={bloquear} onClick={()=>{setAbierto(false);setArchivo(null);setError("");}}><X size={16}/> Cancelar</button>
      </div>
    </div>}
  </section>;
}
