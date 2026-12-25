import { ArrowLeft, MapPin, Bike, ShieldCheck } from "lucide-react";
import "../../styles/components/mobile-workspaces.css";
import "../../styles/components/delivery-workspace.css";
import delivery3d from "../../assets/dashboard/delivery-3d.webp";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  activarRepartidor,
  listarZonas,
  type Zona,
} from "../../services/api";

import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import LoadingState from "../../components/ui/LoadingState";
import PageContainer from "../../components/ui/PageContainer";


function ActivarDeliveryPage() {
  const navigate = useNavigate();

  const [zonas, setZonas] = useState<Zona[]>([]);
  const [zonaId, setZonaId] = useState("");
  const [transporte, setTransporte] = useState("");

  const [cargandoZonas, setCargandoZonas] = useState(true);
  const [revision,setRevision]=useState(0);
  const [errorZonas,setErrorZonas]=useState("");
  const [activando, setActivando] = useState(false);
  const [error, setError] = useState("");


  // =========================
  // CARGAR ZONAS
  // =========================

  useEffect(() => {
    let vigente=true;
    setCargandoZonas(true);setErrorZonas("");
    listarZonas().then(data=>{if(vigente){setZonas(data);setZonaId(prev=>data.some(z=>String(z.id)===prev)?prev:"");}})
      .catch(e=>{if(vigente){setZonas([]);setErrorZonas(e instanceof Error?e.message:"No pudimos cargar las zonas.");}})
      .finally(()=>{if(vigente)setCargandoZonas(false);});
    return()=>{vigente=false;};
  }, [revision]);


  // =========================
  // ACTIVAR DELIVERY
  // =========================

  const handleActivar = async () => {
    if (activando || cargandoZonas || errorZonas || !zonas.some(z=>String(z.id)===zonaId)) {
      setError("Seleccioná una zona");
      return;
    }

    if (!transporte) {
      setError("Seleccioná un medio de transporte");
      return;
    }

    try {
      setError("");
      setActivando(true);

      await activarRepartidor({
        zona_id: Number(zonaId),
        transporte,
      });

      navigate("/delivery");
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "No pudimos activar Delivery"
      );
    } finally {
      setActivando(false);
    }
  };


  // =========================
  // PANTALLA
  // =========================

  return (
    <PageContainer className="delivery-workspace mobile-workspace courier-workspace">

      <Link
        className="flow-back"
        to="/delivery"
      >
        <ArrowLeft size={17}/> Delivery
      </Link>


      <header className="courier-hero"><img src={delivery3d} alt=""/><div><h1>Configurá tu perfil</h1><p>Elegí tu zona de trabajo y cómo te vas a mover.</p></div></header>


      <Card className="delivery-activate-card">

        {cargandoZonas ? (

          <LoadingState message="Cargando zonas..." />

        ) : errorZonas ? (
          <div className="flow-empty" role="alert"><MapPin size={28}/><h2>No pudimos consultar las zonas</h2><p>{errorZonas}</p><Button onClick={()=>setRevision(r=>r+1)}>Reintentar</Button></div>
        ) : zonas.length===0 ? (
          <div className="flow-empty"><MapPin size={28}/><h2>Todavía no hay zonas habilitadas</h2><p>Cuando MiniLoop habilite una zona de trabajo, vas a poder activar tu perfil.</p><Button onClick={()=>setRevision(r=>r+1)}>Consultar nuevamente</Button></div>
        ) : (
          <div className="delivery-activate-form">

            <div className="delivery-form-field">

              <label
                className="delivery-form-field__label"
                htmlFor="delivery-zona"
              >
                <MapPin size={18}/> Zona de trabajo
              </label>

              <select
                id="delivery-zona"
                className="delivery-form-field__select"
                value={zonaId}
                onChange={(event) =>
                  setZonaId(event.target.value)
                }
                disabled={activando}
              >
                <option value="">
                  Seleccioná una zona
                </option>

                {zonas.map((zona) => (
                  <option
                    key={zona.id}
                    value={zona.id}
                  >
                    {zona.nombre}
                  </option>
                ))}
              </select>

            </div>


            <div className="delivery-form-field">

              <label
                className="delivery-form-field__label"
                htmlFor="delivery-transporte"
              >
                <Bike size={18}/> Medio de transporte
              </label>

              <select
                id="delivery-transporte"
                className="delivery-form-field__select"
                value={transporte}
                onChange={(event) =>
                  setTransporte(event.target.value)
                }
                disabled={activando}
              >
                <option value="">
                  Seleccioná tu transporte
                </option>

                <option value="A_PIE">
                  A pie
                </option>

                <option value="BICI">
                  Bicicleta
                </option>

                <option value="MOTO">
                  Moto
                </option>

                <option value="AUTO">
                  Auto
                </option>
              </select>

            </div>


            {error && (
              <div
                className="error-message"
                role="alert"
              >
                {error}
              </div>
            )}


            <div className="courier-activate-note"><ShieldCheck size={20}/><span>Tu perfil no queda disponible automáticamente. Vos decidís cuándo iniciar tu jornada.</span></div>
            <div className="delivery-activate-actions">

              <Button
                fullWidth
                disabled={activando||!zonaId||!transporte}
                onClick={handleActivar}
              >
                {activando
                  ? "Activando..."
                  : "Activar mi perfil"}
              </Button>

            </div>

          </div>

        )}

      </Card>

    </PageContainer>
  );
}


export default ActivarDeliveryPage;