import { useActivity } from "../../components/activity/ActivityCenter";
import CommunityRecognition from "../../components/ui/CommunityRecognition";
import CommunityAttention from "../../components/ui/CommunityAttention";
import CommunityPulse from "../../components/ui/CommunityPulse";
import {AccesoProyectos} from "./ProyectosComunidadPage";
import "../../styles/components/community-grid.css";
import { ChevronRight as AccountChevron } from "lucide-react";
import AccountAvatar from "../../components/ui/AccountAvatar";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import {
  ArrowLeft,
  CalendarDays,
  ChevronRight,
  Users,
  Megaphone,
  Wallet,
  UserPlus,
  ChartNoAxesCombined,
  TrendingUp,
  Receipt,
  Building2,
  ClipboardList,
  FilePlus2,
  Files,
  CirclePlus,
  CircleMinus,
  MapPin,
  ShieldCheck,
  CreditCard,
  Lock,
  Store,
  Scale,
} from "lucide-react";

import type { LucideIcon } from "lucide-react";

import { obtenerConsorcio } from "../../services/api";
import type { Consorcio } from "../../services/api";

import PageContainer from "../../components/ui/PageContainer";
import LoadingState from "../../components/ui/LoadingState";
import StatusBadge from "../../components/ui/StatusBadge";

import consorcio3d from "../../assets/dashboard/consorcio-3d.webp";

type OpcionConsorcio = {
  titulo: string;
  descripcion: string;
  ruta: string;
  icono: LucideIcon;
  lecturaDisponible?: boolean;
};

function ConsorcioDetallePage() {
  const { id } = useParams();
  const actividad=useActivity();

  const [consorcio, setConsorcio] =
    useState<Consorcio | null>(null);

  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let vigente = true;
    const cargarConsorcio = async () => {
      try {
        setCargando(true);
        setError("");

        const consorcioId = Number(id);

        if (!consorcioId) {
          setError("Consorcio inválido");
          return;
        }

        const data = await obtenerConsorcio(consorcioId);

        if (vigente) setConsorcio(data);
      } catch (err) {
        if (!vigente) return;
        setError(
          err instanceof Error
            ? err.message
            : "No se pudo cargar el consorcio"
        );
      } finally {
        if (vigente) setCargando(false);
      }
    };

    cargarConsorcio();
    return () => { vigente = false; };
  }, [id]);

  if (cargando || (consorcio && consorcio.id !== Number(id) && !error)) {
    return (
      <PageContainer>
        <LoadingState message="Cargando consorcio..." />
      </PageContainer>
    );
  }

  if (error || !consorcio) {
    return (
      <PageContainer>
        <section className="consortium-hub">
          <Link
            className="consortium-hub__back"
            to="/consorcios"
          >
            <ArrowLeft size={17} />
            Mis consorcios
          </Link>

          <div className="error-message">
            {error || "Consorcio no encontrado"}
          </div>
        </section>
      </PageContainer>
    );
  }


  const esAdministrador =
    consorcio.rol === "ADMINISTRADOR";

  const suscripcionVigente =
    consorcio.suscripcion_vigente === true;

  const base = `/consorcios/${consorcio.id}`;




  const comunidad: OpcionConsorcio[] = [
    { titulo: "Comercios de mi comunidad", descripcion: esAdministrador ? "Configurá el barrio y conocé los comercios" : "Comprá en negocios de tu zona", ruta: "comercios", icono: Store },
    {
      titulo: "Miembros",
      descripcion: "Tu comunidad",
      ruta: "miembros",
      icono: Users,
    },
    {
      titulo: "Comunicados",
      descripcion: "Noticias y avisos",
      ruta: "comunicados",
      icono: Megaphone,
    },
    { titulo: "Calendario", descripcion: "Agenda comunitaria", ruta: "calendario", icono: CalendarDays },
    {
      titulo: "Documentación",
      descripcion: esAdministrador ? "Archivos y registro de publicaciones" : "Actas, reglamentos y archivos compartidos",
      lecturaDisponible: true,
      ruta: "documentos",
      icono: Files,
    },
    {
      titulo: "Solicitudes",
      descripcion: "Reclamos y seguimiento",
      ruta: "solicitudes",
      icono: ClipboardList,
    },
    {
      titulo: "Mis expensas",
      descripcion: "Consultá tus pagos",
      ruta: "mis-expensas",
      icono: Wallet,
    },
  ];

  if (!esAdministrador) {
    comunidad.push({ titulo: "Mi estado de cuenta", descripcion: "Expensas pagadas y pendientes", ruta: "cuentas-corrientes", icono: Wallet });
  }

  if (esAdministrador) {
    comunidad.push({
      titulo: "Invitaciones",
      descripcion: "Invitá a tus vecinos",
      ruta: "invitaciones",
      icono: UserPlus,
    });
  }

  const economia: OpcionConsorcio[] = [
    {
      titulo: "Resumen económico",
      descripcion: "Balance y recaudación",
      ruta: "resumen-economico",
      icono: ChartNoAxesCombined,
    },
    {
      titulo: "Ingresos",
      descripcion: "Dinero recibido",
      ruta: "ingresos",
      icono: TrendingUp,
    },
    {
      titulo: "Gastos",
      descripcion: "Egresos y comprobantes",
      ruta: "gastos",
      icono: Receipt,
    },
  ];

  const administracion: OpcionConsorcio[] = [
    { titulo: "Expensas y deudas", descripcion: "Vencimientos, recargos y pagos por unidad", ruta: "cuentas-corrientes", icono: Wallet },
    {
      titulo: "Unidades",
      descripcion: "Departamentos",
      ruta: "unidades",
      icono: Building2,
    },
    {
      titulo: "Expensas",
      descripcion: "Gestioná las expensas",
      ruta: "expensas",
      icono: ClipboardList,
    },
    {
      titulo: "Generar liquidación",
      descripcion: "Nuevo período",
      ruta: "liquidaciones/nueva",
      icono: FilePlus2,
    },
    {
      titulo: "Ver liquidaciones",
      descripcion: "Historial de períodos",
      ruta: "liquidaciones",
      icono: Files,
    },
    {
      titulo: "Registrar ingreso",
      descripcion: "Agregar un ingreso",
      ruta: "ingresos/nuevo",
      icono: CirclePlus,
    },
    {
      titulo: "Registrar gasto",
      descripcion: "Agregar un gasto",
      ruta: "gastos/nuevo",
      icono: CircleMinus,
    },
  ];


  const renderOpciones = (
    opciones: OpcionConsorcio[]
  ) => (
    <div className="consortium-hub__grid">
      {opciones.map((opcion) => {
        const Icono = opcion.icono;
        const disponible = suscripcionVigente || opcion.lecturaDisponible === true;
        const cantidad=actividad.items.filter(a=>a.area==="consorcio"&&a.contexto===consorcio.id&&a.accion&&a.ruta===base+"/"+opcion.ruta).length;

        const contenido = (
          <>
            <span
              className="consortium-hub__icon"
              aria-hidden="true"
            >
              <Icono size={23} strokeWidth={2} />
            </span>

            <div className="consortium-hub__option-content">
              <strong>{opcion.titulo}{cantidad>0&&<span className="module-count" aria-label={cantidad+" pendientes"}>{cantidad}{actividad.limited("consorcio")?"+":""}</span>}</strong>
              <span>{opcion.descripcion}</span>
            </div>

            {disponible ? (
              <ChevronRight
                className="consortium-hub__arrow"
                size={17}
                aria-hidden="true"
              />
            ) : (
              <Lock
                className="consortium-hub__arrow"
                size={17}
                aria-hidden="true"
              />
            )}
          </>
        );

        if (!disponible) {
          return (
            <div
              key={opcion.ruta}
              className="
                consortium-hub__option
                consortium-hub__option--locked
              "
              aria-disabled="true"
              title="Requiere una suscripción vigente"
            >
              {contenido}
            </div>
          );
        }

        return (
          <Link
            key={opcion.ruta}
            className="consortium-hub__option"
            data-route={opcion.ruta}
            to={opcion.ruta === "/legal" ? "/legal" : `${base}/${opcion.ruta}`}
          >
            {contenido}
          </Link>
        );
      })}
    </div>
  );


  return (
    <PageContainer>
      <section className="consortium-hub">

        <nav className="consortium-hub__navigation">
          <Link
            className="consortium-hub__back"
            to="/consorcios"
          >
            <ArrowLeft size={17} />
            Mis consorcios
          </Link>

          <Link to="/perfil" className="avatar-account-link"><AccountAvatar /><span>Mi cuenta</span><AccountChevron size={16} /></Link>
        </nav>

        <header className="consortium-hub__header">

          <div className="consortium-hub__visual">
            <img
              src={consorcio3d}
              alt=""
              aria-hidden="true"
            />
          </div>

          <div className="consortium-hub__identity">
            <span className="consortium-hub__eyebrow">
              MI COMUNIDAD
            </span>

            <h1>{consorcio.nombre}</h1>

            <p>
              <MapPin size={14} aria-hidden="true" />
              {consorcio.direccion}
            </p>
          </div>

          <div className="consortium-hub__badges">
            <StatusBadge status={consorcio.estado} />

            <span className="consortium-hub__role">
              <ShieldCheck size={15} aria-hidden="true" />

              {esAdministrador
                ? "Administrador"
                : "Miembro"}
            </span>
          </div>

        </header>

        {suscripcionVigente && <CommunityPulse key={consorcio.id} id={consorcio.id} />}
        {suscripcionVigente && <AccesoProyectos id={consorcio.id} />}
        {suscripcionVigente && <CommunityAttention id={consorcio.id} admin={esAdministrador} />}
        {suscripcionVigente && <CommunityRecognition key={consorcio.id} id={consorcio.id} />}


        {!suscripcionVigente && (
          <section className="consortium-hub__section">
            <h2>Suscripción</h2>

            <div className="consortium-hub__activation">
              <span className="consortium-hub__icon">
                <CreditCard size={26} strokeWidth={2} />
              </span>

              <div className="consortium-hub__activation-content">
                <h3>Activá tu comunidad</h3>

                <p>
                  {esAdministrador
                    ? "Necesitás una suscripción vigente para acceder a todas las herramientas de MiniLoop."
                    : "Tu administrador debe activar la suscripción para habilitar las herramientas de tu comunidad."}
                </p>

                {esAdministrador && (
                  <Link className="consortium-hub__activation-button" to={`${base}/suscripcion`}>
                    Ver plan y contratación <ChevronRight size={18} />
                  </Link>
                )}
              </div>
            </div>
          </section>
        )}


        <section className="consortium-hub__section consortium-hub__section--documents">
          <h2>Documentación y servicio</h2>
          {renderOpciones([
            ...comunidad.filter(o=>o.ruta==="documentos"),
            ...(esAdministrador ? [{titulo:"Mi suscripción y contrato", descripcion:"Plan, pagos y condiciones de MiniLoop", ruta:"suscripcion", icono:CreditCard, lecturaDisponible:true},{titulo:"Historial de operaciones", descripcion:"Acciones y responsables de tu consorcio", ruta:"auditoria", icono:ShieldCheck, lecturaDisponible:true}] : []),
            {titulo:"Centro legal y privacidad", descripcion:"Condiciones generales, derechos y ayuda", ruta:"/legal", icono:Scale, lecturaDisponible:true},
          ])}
        </section>

        {esAdministrador && <section className="consortium-hub__section consortium-hub__section--admin">
          <h2>Cobranza y expensas</h2>
          {renderOpciones(administracion.filter(o=>["cuentas-corrientes","expensas"].includes(o.ruta)))}
        </section>}
        <section className="consortium-hub__section consortium-hub__section--community">
          <h2>Mi comunidad</h2>
          {renderOpciones(comunidad.filter(o=>!["mis-expensas","cuentas-corrientes","invitaciones","documentos"].includes(o.ruta)))}
        </section>
        <section className="consortium-hub__section consortium-hub__section--personal">
          <h2>Mis pagos</h2>
          {renderOpciones(comunidad.filter(o=>["mis-expensas","cuentas-corrientes"].includes(o.ruta)))}
        </section>
        <section className="consortium-hub__section consortium-hub__section--economic">
          <h2>Transparencia económica</h2>
          {renderOpciones(economia)}
        </section>
        {esAdministrador&&<>
          <section className="consortium-hub__section consortium-hub__section--movements">
            <h2>Registrar movimientos</h2>
            {renderOpciones(administracion.filter(o=>["ingresos/nuevo","gastos/nuevo"].includes(o.ruta)))}
          </section>
          <section className="consortium-hub__section consortium-hub__section--liquidations">
            <h2>Liquidaciones</h2>
            {renderOpciones(administracion.filter(o=>o.ruta.startsWith("liquidaciones")))}
          </section>
          <section className="consortium-hub__section consortium-hub__section--management">
            <h2>Organización del consorcio</h2>
            {renderOpciones([...administracion.filter(o=>o.ruta==="unidades"),...comunidad.filter(o=>o.ruta==="invitaciones")])}
          </section>
        </>}
      </section>
    </PageContainer>
  );
}

export default ConsorcioDetallePage;

