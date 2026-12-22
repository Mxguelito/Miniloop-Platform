
import "../../styles/components/announcements-premium.css";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import {
  ArrowLeft,
  Megaphone,
  SquarePen,
  Send,
  Bell,
  CalendarDays,
  CheckCircle2,
  Search,
  Pin,
} from "lucide-react";

import {
  crearComunicado,
  listarLecturasComunicados,
  confirmarLecturaComunicado,
  listarComunicados,
  obtenerConsorcio,
} from "../../services/api";

import type {
  Comunicado,
  CategoriaComunicado,
  Consorcio,
} from "../../services/api";

import PageContainer from "../../components/ui/PageContainer";
import LoadingState from "../../components/ui/LoadingState";

const categorias: Record<CategoriaComunicado, string> = { GENERAL: "General", MANTENIMIENTO: "Mantenimiento", ASAMBLEA: "Asamblea", SEGURIDAD: "Seguridad", EXPENSAS: "Expensas" };

function ComunicadosConsorcioPage() {
  const { id } = useParams();

  const [consorcio, setConsorcio] =
    useState<Consorcio | null>(null);

  const [comunicados, setComunicados] =
    useState<Comunicado[]>([]);

  const [lecturas, setLecturas] = useState<number[]>([]);
  const [confirmando, setConfirmando] = useState<number | null>(null);
  const [categoria, setCategoria] = useState<CategoriaComunicado>('GENERAL');
  const [importante, setImportante] = useState(false);
  const [busqueda, setBusqueda] = useState("");
  const visibles = comunicados.filter(c => `${c.titulo} ${c.mensaje} ${categorias[c.categoria ?? "GENERAL"]}`.toLocaleLowerCase("es-AR").includes(busqueda.trim().toLocaleLowerCase("es-AR"))).sort((a,b) => Number(!!b.importante) - Number(!!a.importante) || new Date(b.fecha_creacion).getTime() - new Date(a.fecha_creacion).getTime());
  const [titulo, setTitulo] = useState("");
  const [mensaje, setMensaje] = useState("");

  const [cargando, setCargando] = useState(true);
  const [publicando, setPublicando] = useState(false);
  const [error, setError] = useState("");
  const [exito, setExito] = useState("");

  const esAdministrador =
    consorcio?.rol === "ADMINISTRADOR";

  // =========================
  // CARGAR DATOS
  // =========================

  useEffect(() => {
    const cargarDatos = async () => {
      try {
        setCargando(true);
        setBusqueda("");
        setError("");

        const consorcioId = Number(id);

        if (!consorcioId) {
          setError("Consorcio inválido");
          return;
        }

        const [datosConsorcio, datosComunicados, datosLecturas] =
          await Promise.all([
            obtenerConsorcio(consorcioId),
            listarComunicados(consorcioId),
            listarLecturasComunicados(consorcioId),
          ]);

        setConsorcio(datosConsorcio);
        setComunicados(datosComunicados);
        setLecturas(datosLecturas);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "No se pudieron cargar los comunicados."
        );
      } finally {
        setCargando(false);
      }
    };

    cargarDatos();
  }, [id]);

  // =========================
  // PUBLICAR
  // =========================

  const publicar = async () => {
    if (!esAdministrador || publicando) return;

    try {
      setError("");
      setExito("");

      const consorcioId = Number(id);
      const tituloLimpio = titulo.trim();
      const mensajeLimpio = mensaje.trim();

      if (
        !consorcioId ||
        !tituloLimpio ||
        !mensajeLimpio
      ) {
        setError("Completá el título y el mensaje.");
        return;
      }

      setPublicando(true);

      const nuevoComunicado = await crearComunicado(
        consorcioId,
        {
          titulo: tituloLimpio,
          mensaje: mensajeLimpio,
          categoria,
          importante,
        }
      );

      setComunicados((actuales) => [
        nuevoComunicado,
        ...actuales,
      ]);

      setCategoria("GENERAL");
      setImportante(false);
      setTitulo("");
      setMensaje("");
      setExito("Comunicado publicado correctamente.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo publicar el comunicado."
      );
    } finally {
      setPublicando(false);
    }
  };

  // =========================
  // CARGANDO
  // =========================

  async function confirmar(idComunicado: number) {
    setConfirmando(idComunicado);
    setError("");
    try {
      await confirmarLecturaComunicado(Number(id), idComunicado);
      setLecturas(prev => [...new Set([...prev, idComunicado])]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No pudimos confirmar la lectura.");
    } finally { setConfirmando(null); }
  }

  if (cargando) {
    return (
      <PageContainer>
        <LoadingState message="Cargando comunicados..." />
      </PageContainer>
    );
  }

  // =========================
  // VISTA
  // =========================

  return (
    <PageContainer>
      <section className="communications-hub">

        <nav className="communications-hub__nav">
          <Link
            className="communications-hub__back"
            to={`/consorcios/${id}`}
          >
            <ArrowLeft size={18} />
            Mi consorcio
          </Link>

          <span className="communications-hub__brand">
            MINILOOP
          </span>
        </nav>

        <header className="communications-hub__header">
          <div className="communications-hub__header-icon">
            <Megaphone size={27} />
          </div>

          <div>
            <h1>Comunicados</h1>
            <p>Toda tu comunidad, informada.</p>
          </div>
        </header>

        {error && (
          <div
            className="communications-hub__error"
            role="alert"
          >
            {error}
          </div>
        )}

        {exito && (
          <div
            className="communications-hub__success"
            role="status"
          >
            <CheckCircle2 size={18} />
            {exito}
          </div>
        )}

        <div
          className={`communications-hub__layout ${
            !esAdministrador
              ? "communications-hub__layout--reader"
              : ""
          }`}
        >

          {/* NUEVA PUBLICACIÓN */}

          {esAdministrador && (
            <article className="communications-hub__composer">

              <div className="communications-hub__section-heading">
                <SquarePen size={21} />
                <h2>Nueva publicación</h2>
              </div>

              <p className="communications-hub__description">
                Compartí novedades con tus vecinos.
              </p>

              <form
                className="communications-hub__form"
                onSubmit={(e) => {
                  e.preventDefault();
                  void publicar();
                }}
              >

                <div className="communications-hub__field">
                  <label htmlFor="comunicado-titulo">
                    Título
                  </label>

                  <input
                    id="comunicado-titulo"
                    type="text"
                    placeholder="Ej.: Corte de agua"
                    maxLength={150}
                    value={titulo}
                    onChange={(e) =>
                      setTitulo(e.target.value)
                    }
                    disabled={publicando}
                    required
                  />
                </div>

                <div className="communications-hub__field">
                  <label htmlFor="comunicado-mensaje">
                    Mensaje
                  </label>

                  <textarea
                    id="comunicado-mensaje"
                    placeholder="Escribí el comunicado..."
                    maxLength={5000}
                    value={mensaje}
                    onChange={(e) =>
                      setMensaje(e.target.value)
                    }
                    disabled={publicando}
                    rows={5}
                    required
                  />
                </div>

                <div className="communications-hub__field">
                  <label htmlFor="comunicado-categoria">Categoría</label>
                  <select id="comunicado-categoria" value={categoria} disabled={publicando} onChange={e => setCategoria(e.target.value as CategoriaComunicado)} className="announcement-select">
                    {Object.entries(categorias).map(([value,label]) => <option key={value} value={value}>{label}</option>)}
                  </select>
                  <label className="announcement-priority"><span className="announcement-priority__copy"><strong><Pin size={16}/> Destacar como importante</strong><small>Aparecerá primero en la cartelera.</small></span><input className="announcement-switch" type="checkbox" role="switch" checked={importante} disabled={publicando} onChange={e => setImportante(e.target.checked)} /></label>
                </div>
                <button
                  type="submit"
                  className="communications-hub__publish"
                  disabled={
                    publicando ||
                    !titulo.trim() ||
                    !mensaje.trim()
                  }
                >
                  <Send size={17} />

                  {publicando
                    ? "Publicando..."
                    : "Publicar comunicado"}
                </button>

              </form>

            </article>
          )}

          {/* CARTELERA */}

          <section className="communications-hub__feed">

            <div className="communications-hub__feed-header">

              <div className="communications-hub__section-heading">
                <Bell size={21} />
                <h2>Últimas novedades</h2>
              </div>

              <span className="communications-hub__count">
                {esAdministrador ? comunicados.length : `${comunicados.filter(c => !lecturas.includes(c.id)).length} sin leer`}
              </span>

            </div>

            {comunicados.length > 0 && <div className="communications-hub__field announcement-search">
              <label htmlFor="buscar-comunicados"><Search size={16} /> Buscar comunicados</label>
              <input id="buscar-comunicados" type="search" placeholder="Buscar por título, contenido o categoría" value={busqueda} onChange={e => setBusqueda(e.target.value)} />
            </div>}
            {comunicados.length === 0 ? (
              <div className="communications-hub__empty">

                <div className="communications-hub__empty-icon">
                  <Megaphone size={30} />
                </div>

                <h3>Todavía no hay comunicados</h3>

                <p>
                  Las novedades de tu comunidad
                  aparecerán acá.
                </p>

              </div>
            ) : (
              <div className="communications-hub__list">

                {visibles.length === 0 && <p role="status">No encontramos comunicados para tu búsqueda.</p>}
                {visibles.map((comunicado) => (
                  <article
                    key={comunicado.id}
                    className={`communications-hub__card announcement-card ${comunicado.importante ? "announcement-card--priority" : ""}`}
                  >

                    <div className="communications-hub__card-header">

                      <div className="communications-hub__card-icon">
                        <Megaphone size={20} />
                      </div>

                      <div className="communications-hub__card-info">
                        <div className="announcement-tags"><span className="announcement-tag">{categorias[comunicado.categoria ?? "GENERAL"]}</span>{comunicado.importante && <span className="announcement-tag announcement-tag--priority"><Pin size={12}/> Importante</span>}</div>
                        <h3>{comunicado.titulo}</h3>
                        <small>Administración del consorcio</small>

                        <time
                          className="communications-hub__date"
                          dateTime={comunicado.fecha_creacion}
                        >
                          <CalendarDays size={13} />

                          {new Date(
                            comunicado.fecha_creacion
                          ).toLocaleString("es-AR", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </time>
                      </div>

                    </div>

                    <p className="communications-hub__message" style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
                      {comunicado.mensaje}
                    </p>
                    {!esAdministrador && (lecturas.includes(comunicado.id) ? <span className="announcement-read"><CheckCircle2 size={15} /> Lectura confirmada</span> : <button type="button" className="announcement-read-button" disabled={confirmando !== null} onClick={() => void confirmar(comunicado.id)}><CheckCircle2 size={16} /> {confirmando === comunicado.id ? "Confirmando..." : "Marcar como leído"}</button>)}

                  </article>
                ))}

              </div>
            )}

          </section>

        </div>

      </section>
    </PageContainer>
  );
}

export default ComunicadosConsorcioPage;
