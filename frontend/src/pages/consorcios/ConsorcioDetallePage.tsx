import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import {
  ArrowLeft,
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
} from "lucide-react";

import type { LucideIcon } from "lucide-react";

import { obtenerConsorcio } from "../../services/api";
import type { Consorcio } from "../../services/api";

import PageContainer from "../../components/ui/PageContainer";
import LoadingState from "../../components/ui/LoadingState";
import StatusBadge from "../../components/ui/StatusBadge";

import consorcio3d from "../../assets/dashboard/consorcio-3d.png";

type OpcionConsorcio = {
  titulo: string;
  descripcion: string;
  ruta: string;
  icono: LucideIcon;
};

function ConsorcioDetallePage() {
  const { id } = useParams();

  const [consorcio, setConsorcio] =
    useState<Consorcio | null>(null);

  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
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

        setConsorcio(data);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "No se pudo cargar el consorcio"
        );
      } finally {
        setCargando(false);
      }
    };

    cargarConsorcio();
  }, [id]);

  if (cargando) {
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

  const base = `/consorcios/${consorcio.id}`;

  const comunidad: OpcionConsorcio[] = [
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
    {
      titulo: "Mis expensas",
      descripcion: "Consultá tus pagos",
      ruta: "mis-expensas",
      icono: Wallet,
    },
  ];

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

        return (
          <Link
            key={opcion.ruta}
            className="consortium-hub__option"
            to={`${base}/${opcion.ruta}`}
          >
            <span
              className="consortium-hub__icon"
              aria-hidden="true"
            >
              <Icono size={23} strokeWidth={2} />
            </span>

            <div className="consortium-hub__option-content">
              <strong>{opcion.titulo}</strong>
              <span>{opcion.descripcion}</span>
            </div>

            <ChevronRight
              className="consortium-hub__arrow"
              size={17}
              aria-hidden="true"
            />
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

          <span className="consortium-hub__brand">
            MINILOOP
          </span>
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

        <section className="
          consortium-hub__section
          consortium-hub__section--community
        ">
          <h2>Comunidad</h2>
          {renderOpciones(comunidad)}
        </section>

        <section className="
          consortium-hub__section
          consortium-hub__section--economic
        ">
          <h2>Transparencia económica</h2>
          {renderOpciones(economia)}
        </section>

        {esAdministrador && (
          <section className="
            consortium-hub__section
            consortium-hub__section--admin
          ">
            <h2>Administración</h2>
            {renderOpciones(administracion)}
          </section>
        )}

      </section>
    </PageContainer>
  );
}

export default ConsorcioDetallePage;