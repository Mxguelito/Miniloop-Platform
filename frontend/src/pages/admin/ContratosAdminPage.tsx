import PageContainer from "../../components/ui/PageContainer";
import OfertasConsorcio from "../../components/ui/OfertasConsorcio";
import { OwnerHeader } from "./PlatformShared";
import "../../styles/components/control-plataforma.css";
export default function ContratosAdminPage(){
  return <div className="platform-control"><PageContainer className="platform-container">
    <OwnerHeader titulo="Contratos y propuestas" descripcion="Gestioná el envío y las respuestas de cada consorcio." actual="contratos"/>
    <OfertasConsorcio consorcioId={null}/>
  </PageContainer></div>;
}
