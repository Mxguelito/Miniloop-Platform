import { useState } from "react";
import { urlFotoComercio } from "../../services/api/commerce";
import tienda from "../../assets/comercios/comercio-3d.webp";
import kiosco from "../../assets/comercios/kiosco-3d.webp";
import panaderia from "../../assets/comercios/panaderia-3d.webp";
import "../../styles/components/identidad-comercio.css";

export default function FotoComercio({id,nombre,categoria,version,large=false,preview}:{
  id:number;nombre:string;categoria?:string;version?:string|null;large?:boolean;preview?:string;
}) {
  const url=urlFotoComercio(id,version);
  const [fallida,setFallida]=useState<string|null>(null);
  const cat=categoria?.toLowerCase()??"";
  const defecto=cat.includes("panader")?panaderia:cat.includes("kios")?kiosco:tienda;
  const real=preview||((url&&fallida!==url)?url:null);
  return <span className={`shop-avatar ${large?"shop-avatar--large":""} ${real?"shop-avatar--photo":""}`}>
    <img src={real||defecto} alt={real?`Foto de ${nombre}`:""} loading={large?"eager":"lazy"} decoding="async" onError={()=>{if(url&&!preview)setFallida(url);}}/>
  </span>;
}
