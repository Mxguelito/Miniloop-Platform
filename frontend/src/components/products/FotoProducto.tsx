import { useState } from "react";
import { Package } from "lucide-react";
import { urlFotoProducto } from "../../services/api/commerce";

export default function FotoProducto({ comercioId, productoId, version, nombre }:
  { comercioId:number; productoId:number; version?:string|null; nombre:string }) {
  const url=urlFotoProducto(comercioId,productoId,version);
  const [fallida,setFallida]=useState<string|null>(null);
  return <div className={`ficha-foto ${url&&fallida!==url?"ficha-foto--cargada":""}`}>
    {url&&fallida!==url?<img loading="lazy" decoding="async" src={url} alt={`Foto de ${nombre}`} onError={()=>setFallida(url)}/>:<div className="ficha-foto-vacia"><Package size={34} aria-hidden="true"/><small>{url?"Foto no disponible":"Sin foto"}</small></div>}
  </div>;
}
