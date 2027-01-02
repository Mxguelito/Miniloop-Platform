import BrandMark from "../../components/branding/BrandMark";

import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import {
  ArrowLeft,
  TrendingUp,
  Wallet,
  ReceiptText,
  Building2,
  ArrowDownLeft,
  CalendarDays,
  ShieldCheck,
  Layers,
} from "lucide-react";

import { listarIngresos } from "../../services/api";

import type {
  IngresosListado,
} from "../../services/api";

import PageContainer from "../../components/ui/PageContainer";
import LoadingState from "../../components/ui/LoadingState";

function formatearDinero(valor: number | string) {
  return Number(valor).toLocaleString("es-AR", {
    style: "currency",
    currency: "ARS",
  });
}

function formatearFecha(fecha: string) {
  return new Date(
    `${fecha}T00:00:00`
  ).toLocaleDateString("es-AR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function IngresosPage() {
  const { id } = useParams();

  const [ingresos, setIngresos] =
    useState<IngresosListado | null>(null);

  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  // =========================
  // CARGAR INGRESOS
  // =========================

  useEffect(() => {
    let activo = true;

    const cargarIngresos = async () => {
      try {
        setCargando(true);
        setError("");
        setIngresos(null);

        const consorcioId = Number(id);

        if (!consorcioId) {
          throw new Error("Consorcio inválido");
        }

        const data = await listarIngresos(
          consorcioId
        );

        if (activo) {
          setIngresos(data);
        }

      } catch (err) {

        if (activo) {
          setError(
            err instanceof Error
              ? err.message
              : "No se pudieron cargar los ingresos"
          );
        }

      } finally {

        if (activo) {
          setCargando(false);
        }

      }
    };

    cargarIngresos();

    return () => {
      activo = false;
    };

  }, [id]);

  // =========================
  // DATOS
  // =========================

  const esVistaDetallada =
    ingresos?.vista === "DETALLADA";

  const totalIngresos =
    Number(ingresos?.total ?? 0);

  const movimientos = esVistaDetallada
    ? ingresos?.movimientos ?? []
    : [];

  const categorias = !esVistaDetallada
    ? ingresos?.resumen ?? []
    : [];

  const cantidad = esVistaDetallada
    ? movimientos.length
    : categorias.length;

  const grupos = Array.from(
    new Set(
      movimientos.map((ingreso) => ingreso.fecha)
    )
  )
    .sort((a, b) => b.localeCompare(a))
    .map((fecha) => ({
      fecha,
      movimientos: movimientos.filter(
        (ingreso) => ingreso.fecha === fecha
      ),
    }));

  // =========================
  // VISTA
  // =========================

  return (
    <PageContainer>

      <section className="finance-hub income-hub">

        {/* NAVEGACIÓN */}

        <nav className="finance-hub__nav">

          <Link
            className="finance-hub__back"
            to={`/consorcios/${id}`}
          >
            <ArrowLeft size={18} />
            Mi consorcio
          </Link>

          <span className="finance-hub__brand"><BrandMark /></span>

        </nav>

        {/* ENCABEZADO */}

        <header className="finance-hub__header">

          <div className="finance-hub__header-icon income-hub__header-icon">
            <TrendingUp size={28} />
          </div>

          <div>
            <h1>Ingresos</h1>

            <p>
              Conocé el origen de los fondos
              de tu comunidad.
            </p>
          </div>

        </header>

        {/* ERROR */}

        {error && (
          <div
            className="finance-hub__error"
            role="alert"
          >
            {error}
          </div>
        )}

        {/* CARGANDO */}

        {cargando && (
          <LoadingState
            message="Cargando ingresos..."
          />
        )}

        {!cargando && !error && ingresos && (

          <>

            {/* TOTAL REGISTRADO */}

            <article className="income-hub__balance">

              <div className="income-hub__balance-content">

                <span>
                  Total de ingresos registrados
                </span>

                <strong>
                  {formatearDinero(totalIngresos)}
                </strong>

                <small>
                  Ingresos acumulados del consorcio
                </small>

              </div>

              <div className="income-hub__balance-icon">
                <Wallet size={34} />
              </div>

            </article>

            {/* ENCABEZADO DEL HISTORIAL */}

            <div className="income-hub__list-header">

              <div>

                <h2>
                  {esVistaDetallada
                    ? "Historial de ingresos"
                    : "Ingresos por categoría"}
                </h2>

                <p>
                  {esVistaDetallada
                    ? "Detalle de los movimientos registrados."
                    : "Distribución de los ingresos colectivos."}
                </p>

              </div>

              <span className="income-hub__count">

                <Layers size={15} />

                {cantidad}{" "}

                {esVistaDetallada
                  ? cantidad === 1
                    ? "movimiento"
                    : "movimientos"
                  : cantidad === 1
                    ? "categoría"
                    : "categorías"}

              </span>

            </div>

            {/* ESTADO VACÍO */}

            {cantidad === 0 && (

              <article className="finance-hub__panel income-hub__empty">

                <div className="income-hub__movement-icon">
                  <Wallet size={25} />
                </div>

                <h3>Todavía no hay ingresos</h3>

                <p>
                  Los ingresos registrados aparecerán
                  en esta sección.
                </p>

              </article>

            )}

            {/* VISTA ADMINISTRATIVA */}

            {esVistaDetallada && (

              <div className="income-hub__groups">

                {grupos.map((grupo) => (

                  <article
                    key={grupo.fecha}
                    className="income-hub__group"
                  >

                    <header className="income-hub__date">

                      <CalendarDays size={15} />

                      {formatearFecha(grupo.fecha)}

                    </header>

                    <div className="income-hub__movements">

                      {grupo.movimientos.map((ingreso) => {

                        const esExpensa =
                          ingreso.concepto
                            .toLowerCase()
                            .includes("expensa");

                        return (

                          <div
                            key={ingreso.id}
                            className="income-hub__movement"
                          >

                            <div className="income-hub__movement-icon">

                              {esExpensa ? (
                                <ReceiptText size={22} />
                              ) : (
                                <ArrowDownLeft size={22} />
                              )}

                            </div>

                            <div className="income-hub__movement-info">

                              <h3>{ingreso.concepto}</h3>

                              <span>
                                {esExpensa
                                  ? "Pago de expensas"
                                  : "Ingreso registrado"}
                              </span>

                            </div>

                            <strong className="income-hub__amount">

                              +{formatearDinero(
                                ingreso.monto
                              )}

                            </strong>

                          </div>

                        );
                      })}

                    </div>

                  </article>

                ))}

              </div>

            )}

            {/* VISTA DEL VECINO */}

            {!esVistaDetallada &&
              categorias.length > 0 && (

              <article className="income-hub__group">

                <div className="income-hub__movements">

                  {categorias.map((ingreso) => {

                    const porcentaje =
                      totalIngresos > 0
                        ? Number(ingreso.monto) /
                          totalIngresos * 100
                        : 0;

                    return (

                      <div
                        key={ingreso.tipo}
                        className="income-hub__category"
                      >

                        <div className="income-hub__movement">

                          <div className="income-hub__movement-icon">

                            <Building2 size={22} />

                          </div>

                          <div className="income-hub__movement-info">

                            <h3>{ingreso.concepto}</h3>

                            <span>
                              Ingresos acumulados
                            </span>

                          </div>

                          <strong className="income-hub__amount">

                            {formatearDinero(
                              ingreso.monto
                            )}

                          </strong>

                        </div>

                        <div className="income-hub__distribution">

                          <div
                            className="income-hub__distribution-track"
                            role="progressbar"
                            aria-label={ingreso.concepto}
                            aria-valuenow={Math.min(
                              100,
                              Math.max(0, porcentaje)
                            )}
                            aria-valuemin={0}
                            aria-valuemax={100}
                          >

                            <div
                              style={{
                                width: `${Math.min(
                                  100,
                                  Math.max(0, porcentaje)
                                )}%`,
                              }}
                            />

                          </div>

                          <span>

                            {porcentaje.toLocaleString(
                              "es-AR",
                              {
                                maximumFractionDigits: 1,
                              }
                            )}%

                          </span>

                        </div>

                      </div>

                    );
                  })}

                </div>

              </article>

            )}

            {/* TRANSPARENCIA */}

            <footer className="finance-hub__footer">

              <ShieldCheck size={22} />

              <div>

                <strong>
                  Transparencia económica
                </strong>

                <p>
                  {esVistaDetallada
                    ? "Consultá los movimientos registrados de tu consorcio desde tu cuenta administrativa."
                    : "Consultá los ingresos colectivos sin exponer información personal de otros vecinos."}
                </p>

              </div>

            </footer>

          </>

        )}

      </section>

    </PageContainer>
  );
}

export default IngresosPage;
