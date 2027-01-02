import BrandMark from "../../components/branding/BrandMark";
import UserAvatar from "../../components/ui/UserAvatar";

import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import {
  ArrowLeft,
  Users,
  ShieldCheck,
  Building2,
  UserRound,
  CheckCircle2,
  ChevronDown,
} from "lucide-react";

import {
  obtenerConsorcio,
  listarMiembrosConsorcio,
  listarUnidades,
  asignarUnidadMiembro,
} from "../../services/api";

import type {
  MiembroConsorcio,
  Unidad,
} from "../../services/api";

import PageContainer from "../../components/ui/PageContainer";
import LoadingState from "../../components/ui/LoadingState";

function MiembrosConsorcioPage() {
  const { id } = useParams();

  const [miembros, setMiembros] =
    useState<MiembroConsorcio[]>([]);

  const [unidades, setUnidades] =
    useState<Unidad[]>([]);

  const [unidadesSeleccionadas, setUnidadesSeleccionadas] =
    useState<Record<number, string>>({});

  const [asignando, setAsignando] =
    useState<number | null>(null);

  const [puedeAsignar, setPuedeAsignar] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");

  // =========================
  // CARGAR DATOS
  // =========================

  useEffect(() => {
    const cargarDatos = async () => {
      try {
        setCargando(true);
        setPuedeAsignar(false);
        setError("");

        const consorcioId = Number(id);

        if (!consorcioId) {
          setError("Consorcio inválido");
          return;
        }

        const consorcio = await obtenerConsorcio(consorcioId);
        const admin = consorcio.rol === "ADMINISTRADOR";
        const [miembrosData, unidadesData] =
          await Promise.all([
            listarMiembrosConsorcio(consorcioId),
            listarUnidades(consorcioId),
          ]);

        setPuedeAsignar(admin);
        setMiembros(miembrosData);
        setUnidades(unidadesData);

        const seleccionesIniciales: Record<number, string> = {};

        miembrosData.forEach((miembro) => {
          if (miembro.unidad_id) {
            seleccionesIniciales[miembro.id] =
              String(miembro.unidad_id);
          }
        });

        setUnidadesSeleccionadas(seleccionesIniciales);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "No se pudieron cargar los miembros."
        );
      } finally {
        setCargando(false);
      }
    };

    cargarDatos();
  }, [id]);

  // =========================
  // CAMBIAR UNIDAD
  // =========================

  const cambiarUnidad = (
    miembroId: number,
    unidadId: string
  ) => {
    setUnidadesSeleccionadas((actuales) => ({
      ...actuales,
      [miembroId]: unidadId,
    }));
  };

  // =========================
  // ASIGNAR UNIDAD
  // =========================

  const asignarUnidad = async (miembroId: number) => {
    if (!puedeAsignar) return;
    try {
      setError("");
      setMensaje("");

      const consorcioId = Number(id);
      const unidadId = Number(
        unidadesSeleccionadas[miembroId]
      );

      if (!consorcioId) {
        setError("Consorcio inválido");
        return;
      }

      if (!unidadId) {
        setError("Seleccioná una unidad.");
        return;
      }

      setAsignando(miembroId);

      await asignarUnidadMiembro(
        consorcioId,
        miembroId,
        unidadId
      );

      setMiembros((actuales) =>
        actuales.map((miembro) =>
          miembro.id === miembroId
            ? { ...miembro, unidad_id: unidadId }
            : miembro
        )
      );

      setMensaje("Unidad asignada correctamente.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo asignar la unidad."
      );
    } finally {
      setAsignando(null);
    }
  };

  // =========================
  // INDICADORES
  // =========================

  const totalAdministradores = miembros.filter(
    (miembro) => miembro.rol === "ADMINISTRADOR"
  ).length;

  const totalAsignados = miembros.filter(
    (miembro) => Boolean(miembro.unidad_id)
  ).length;

  // =========================
  // CARGANDO
  // =========================

  if (cargando) {
    return (
      <PageContainer>
        <LoadingState message="Cargando miembros..." />
      </PageContainer>
    );
  }

  // =========================
  // VISTA
  // =========================

  return (
    <PageContainer>
      <section className="members-hub">

        <nav className="members-hub__nav">
          <Link
            className="members-hub__back"
            to={`/consorcios/${id}`}
          >
            <ArrowLeft size={18} />
            Volver al consorcio
          </Link>

          <span className="members-hub__brand"><BrandMark /></span>
        </nav>

        <header className="members-hub__header">
          <div className="members-hub__header-icon">
            <Users size={26} />
          </div>

          <div>
            <h1>Miembros</h1>
            <p>{puedeAsignar ? "Gestioná las personas de tu comunidad." : "Conocé a las personas de tu comunidad."}</p>
          </div>
        </header>

        {/* INDICADORES */}

        {!error && (
          <div className="members-hub__stats">

            <article className="members-hub__stat">
              <div className="members-hub__stat-icon">
                <Users size={21} />
              </div>

              <div>
                <strong>{miembros.length}</strong>
                <span>Miembros</span>
              </div>
            </article>

            <article className="members-hub__stat">
              <div className="members-hub__stat-icon">
                <ShieldCheck size={21} />
              </div>

              <div>
                <strong>{totalAdministradores}</strong>
                <span>Administradores</span>
              </div>
            </article>

            <article className="members-hub__stat members-hub__stat--green">
              <div className="members-hub__stat-icon">
                <Building2 size={21} />
              </div>

              <div>
                <strong>{totalAsignados}</strong>
                <span>Asignados</span>
              </div>
            </article>

          </div>
        )}

        {error && (
          <div className="error-message" role="alert">
            {error}
          </div>
        )}

        {mensaje && (
          <div
            className="members-hub__success"
            role="status"
          >
            <CheckCircle2 size={18} />
            {mensaje}
          </div>
        )}

        <h2 className="members-hub__section-title">
          Personas de tu comunidad
        </h2>

        <div className="members-hub__list">

          {miembros.length === 0 && !error && (
            <div className="members-hub__empty">
              <Users size={30} />
              <p>No hay miembros registrados.</p>
            </div>
          )}

          {miembros.map((miembro) => {
            const esAdministrador =
              miembro.rol === "ADMINISTRADOR";


            return (
              <article
                key={miembro.id}
                className="members-hub__card"
              >

                <div className="members-hub__identity">

                  <UserAvatar nombre={miembro.nombre} avatar={miembro.avatar} />

                  <div className="members-hub__person">
                    <h3>{miembro.nombre}</h3>
                    <p>{miembro.email}</p>
                  </div>

                  <span
                    className={`members-hub__role ${
                      esAdministrador
                        ? "members-hub__role--admin"
                        : ""
                    }`}
                  >
                    {esAdministrador ? (
                      <ShieldCheck size={14} />
                    ) : (
                      <UserRound size={14} />
                    )}

                    {esAdministrador
                      ? "Administrador"
                      : miembro.rol === "MIEMBRO"
                        ? "Miembro"
                        : miembro.rol}
                  </span>

                </div>

                {puedeAsignar ? <div className="members-hub__assignment">

                  <label
                    className="members-hub__field"
                    htmlFor={`unidad-${miembro.id}`}
                  >
                    <span>Unidad asignada</span>

                    <div className="members-hub__select-wrap">

                      <Building2 size={18} />

                      <select
                        id={`unidad-${miembro.id}`}
                        value={
                          unidadesSeleccionadas[miembro.id] ?? ""
                        }
                        onChange={(e) =>
                          cambiarUnidad(
                            miembro.id,
                            e.target.value
                          )
                        }
                        disabled={asignando !== null}
                      >
                        <option value="">
                          Seleccionar unidad
                        </option>

                        {unidades.map((unidad) => (
                          <option
                            key={unidad.id}
                            value={unidad.id}
                          >
                            {unidad.identificador}
                          </option>
                        ))}
                      </select>

                      <ChevronDown
                        size={16}
                        className="members-hub__select-arrow"
                      />

                    </div>
                  </label>

                  <button
                    type="button"
                    className="members-hub__assign"
                    onClick={() =>
                      asignarUnidad(miembro.id)
                    }
                    disabled={
                      asignando !== null ||
                      !unidadesSeleccionadas[miembro.id]
                    }
                  >
                    <CheckCircle2 size={17} />

                    {asignando === miembro.id
                      ? "Asignando..."
                      : "Asignar"}
                  </button>

                </div> : (
                  <div className="members-hub__assignment">
                    <div className="members-hub__field">
                      <span>Unidad asignada</span>
                      <div className="members-hub__select-wrap">
                        <Building2 size={18} />
                        <span>{miembro.unidad_id ? (unidades.find(u => u.id === miembro.unidad_id)?.identificador ?? "Unidad asignada") : "Sin unidad asignada"}</span>
                      </div>
                    </div>
                  </div>
                )}

              </article>
            );
          })}

        </div>

      </section>
    </PageContainer>
  );
}

export default MiembrosConsorcioPage;

