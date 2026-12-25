import { Check, PackageCheck, Store, Truck, CookingPot, ClipboardCheck } from "lucide-react";
import { etapasDelivery, etapaDelivery, etapaRetiro, etapasRetiro } from "../../utils/seguimientoDelivery";
export default function OrderProgress({estado,tipo,estadoEntrega}:{estado:string;tipo:string;estadoEntrega?:string|null}) {
  if(estado==="CANCELADO")return null;
  const delivery=tipo==="DELIVERY";
  if(!delivery&&tipo!=="RETIRO")return null;
  const etapas=delivery?etapasDelivery:etapasRetiro;
  const actual=delivery?etapaDelivery(estadoEntrega):etapaRetiro(estado);
  if(actual<0)return null;
  const icons=delivery?[CookingPot,Store,Truck,PackageCheck]:[ClipboardCheck,CookingPot,Store,PackageCheck];
  const final=estado==="ENTREGADO"&&actual===etapas.length-1;
  return <ol className="order-progress" aria-label={delivery?"Etapas del envío":"Etapas del retiro"}>{etapas.map((e,i)=>{
    const Icon=icons[i];const hecho=i<actual||final;const activo=i===actual&&!final;
    return <li key={e.titulo} data-step={hecho?"done":activo?"current":"pending"} aria-current={activo?"step":undefined}>
      <span className="order-progress-icon" aria-hidden="true">{hecho?<Check size={19}/>:<Icon size={19}/>}</span><span>{e.titulo}</span>
    </li>;
  })}</ol>;
}
