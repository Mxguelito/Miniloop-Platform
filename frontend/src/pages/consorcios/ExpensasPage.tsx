import BrandMark from "../../components/branding/BrandMark";
import PaymentEvidence from "../../components/ui/PaymentEvidence";

import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import {
  ArrowLeft,
  ClipboardList,
  CalendarDays,
  DoorOpen,
  Calculator,
  Save,
  CheckCircle2,
  Clock3,
  Wallet,
  LoaderCircle,
  ShieldCheck,
  Building2,
} from "lucide-react";

import {
  crearExpensa,
  listarExpensas,
  listarUnidades,
  pagarExpensa,
} from "../../services/api";

import type {
  Expensa,
  Unidad,
} from "../../services/api";

import PageContainer from "../../components/ui/PageContainer";
import LoadingState from "../../components/ui/LoadingState";

const MESES = [
  "",
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
];

const formatearMoneda = (monto: number) =>
  monto.toLocaleString("es-AR", {
    style: "currency",
    currency: "ARS",
  });

function ExpensasPage() {

  const { id } = useParams();

  const fechaActual = new Date();

  const [unidades, setUnidades] =
    useState<Unidad[]>([]);

  const [expensas, setExpensas] =
    useState<Expensa[]>([]);

  const [mes, setMes] =
    useState(fechaActual.getMonth() + 1);

  const [anio, setAnio] =
    useState(fechaActual.getFullYear());

  const [montos, setMontos] =
    useState<Record<number, string>>({});

  const [cargando, setCargando] =
    useState(true);

  const [cargandoPeriodo, setCargandoPeriodo] =
    useState(true);

  const [guardando, setGuardando] =
    useState(false);

  const [pagandoId, setPagandoId] =
    useState<number | null>(null);

  const [error, setError] =
    useState("");

  const [errorUnidades, setErrorUnidades] =
    useState("");

  const [errorPeriodo, setErrorPeriodo] =
    useState("");

  const [mensaje, setMensaje] =
    useState("");

  const ocupado =
    guardando || pagandoId !== null;

  const periodoValido =
    Number.isInteger(anio) &&
    anio >= 1900 &&
    anio <= 2100;

  // =========================
  // CARGAR UNIDADES
  // =========================

  useEffect(() => {

    let activo = true;

    const cargar = async () => {

      try {

        setCargando(true);
        setErrorUnidades("");
        setUnidades([]);

        const consorcioId = Number(id);

        if (!consorcioId) {
          throw new Error("Consorcio inválido.");
        }

        const data =
          await listarUnidades(consorcioId);

        if (activo) {
          setUnidades(data);
        }

      } catch (err) {

        if (activo) {

          setErrorUnidades(
            err instanceof Error
              ? err.message
              : "No pudimos cargar las unidades."
          );

        }

      } finally {

        if (activo) {
          setCargando(false);
        }

      }

    };

    void cargar();

    return () => {
      activo = false;
    };

  }, [id]);

  // =========================
  // CARGAR EXPENSAS
  // =========================

  useEffect(() => {

    let activo = true;

    setExpensas([]);
    setMontos({});
    setError("");
    setMensaje("");
    setErrorPeriodo("");
    setCargandoPeriodo(true);

    if (!periodoValido) {

      setErrorPeriodo("Ingresá un año válido.");
      setCargandoPeriodo(false);

      return;

    }

    const cargarExpensas = async () => {

      try {

        const consorcioId = Number(id);

        if (!consorcioId) {
          throw new Error("Consorcio inválido.");
        }

        const data = await listarExpensas(
          consorcioId,
          mes,
          anio
        );

        if (activo) {
          setExpensas(data);
        }

      } catch (err) {

        if (activo) {

          setErrorPeriodo(
            err instanceof Error
              ? err.message
              : "No pudimos cargar las expensas."
          );

        }

      } finally {

        if (activo) {
          setCargandoPeriodo(false);
        }

      }

    };

    void cargarExpensas();

    return () => {
      activo = false;
    };

  }, [id, mes, anio, periodoValido]);

  // =========================
  // CAMBIAR MONTO
  // =========================

  const cambiarMonto = (
    unidadId: number,
    valor: string
  ) => {

    setMontos((actuales) => ({
      ...actuales,
      [unidadId]: valor,
    }));

  };

  // =========================
  // INDICADORES
  // =========================

  const unidadesSinExpensa =
    unidades.filter(
      (unidad) =>
        !expensas.some(
          (expensa) =>
            expensa.unidad_id === unidad.id
        )
    );

  const totalRegistrado =
    expensas.reduce(
      (total, expensa) =>
        total + Number(expensa.monto),
      0
    );

  const totalNuevo =
    unidadesSinExpensa.reduce(
      (total, unidad) => {

        const monto =
          Number(montos[unidad.id]);

        return total + (
          Number.isFinite(monto) && monto > 0
            ? monto
            : 0
        );

      },
      0
    );

  const totalPeriodo =
    totalRegistrado + totalNuevo;

  const expensasPagadas =
    expensas.filter(
      (expensa) =>
        expensa.estado === "PAGADA"
    ).length;

  // =========================
  // GUARDAR EXPENSAS
  // =========================

  const guardarExpensas = async () => {

    if (
      ocupado ||
      cargando ||
      cargandoPeriodo ||
      errorPeriodo ||
      errorUnidades ||
      !periodoValido
    ) {
      return;
    }

    setError("");
    setMensaje("");

    const consorcioId = Number(id);

    if (!consorcioId) {

      setError("Consorcio inválido.");
      return;

    }

    const unidadesConMonto =
      unidadesSinExpensa.filter(
        (unidad) =>
          (montos[unidad.id] ?? "").trim() !== ""
      );

    if (unidadesConMonto.length === 0) {

      setError(
        "Ingresá al menos un monto de expensa."
      );

      return;

    }

    const hayMontoInvalido =
      unidadesConMonto.some((unidad) => {

        const monto =
          Number(montos[unidad.id]);

        return (
          !Number.isFinite(monto) ||
          monto <= 0
        );

      });

    if (hayMontoInvalido) {

      setError(
        "Todos los importes ingresados deben ser mayores a cero."
      );

      return;

    }

    let registradas = 0;

    try {

      setGuardando(true);

      for (const unidad of unidadesConMonto) {

        await crearExpensa(
          consorcioId,
          {
            unidad_id: unidad.id,
            mes,
            anio,
            monto: Number(montos[unidad.id]),
          }
        );

        registradas += 1;

      }

      setMontos({});

      setMensaje(
        `Expensas de ${MESES[mes]} ${anio} guardadas correctamente.`
      );

    } catch (err) {

      const detalle =
        err instanceof Error
          ? err.message
          : "No pudimos guardar las expensas.";

      setError(
        registradas > 0
          ? `Se registraron ${registradas} expensas antes del error. ${detalle}`
          : detalle
      );

    } finally {

      try {

        const actualizadas =
          await listarExpensas(
            consorcioId,
            mes,
            anio
          );

        setExpensas(actualizadas);

      } catch {

        setErrorPeriodo(
          "No pudimos actualizar el listado. Recargá la página antes de continuar."
        );

      }

      setGuardando(false);

    }

  };

  // =========================
  // REGISTRAR PAGO
  // =========================

  const registrarPago = async (
    expensaId: number
  ) => {

    if (
      ocupado ||
      cargandoPeriodo ||
      errorPeriodo ||
      errorUnidades
    ) {
      return;
    }

    setError("");
    setMensaje("");

    const consorcioId = Number(id);

    if (!consorcioId) {

      setError("Consorcio inválido.");
      return;

    }

    try {

      setPagandoId(expensaId);

      await pagarExpensa(
        consorcioId,
        expensaId
      );

      setMensaje(
        "Pago registrado correctamente."
      );

    } catch (err) {

      setError(
        err instanceof Error
          ? err.message
          : "No pudimos registrar el pago."
      );

    } finally {

      try {

        const actualizadas =
          await listarExpensas(
            consorcioId,
            mes,
            anio
          );

        setExpensas(actualizadas);

      } catch {

        setErrorPeriodo(
          "No pudimos actualizar las expensas. Recargá la página."
        );

      }

      setPagandoId(null);

    }

  };

  // =========================
  // VISTA
  // =========================

  return (

    <PageContainer>

      <section className="finance-hub expenses-hub">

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

          <div className="finance-hub__header-icon expenses-hub__header-icon">

            <ClipboardList size={28} />

          </div>

          <div>

            <h1>Expensas</h1>

            <p>
              Gestioná los importes y pagos
              de cada unidad.
            </p>

          </div>

        </header>

        {/* PERÍODO */}

        <article className="expenses-hub__period">

          <div className="expenses-hub__section-heading">

            <div className="expenses-hub__icon">

              <CalendarDays size={23} />

            </div>

            <div>

              <h2>Período de expensas</h2>

              <p>
                Seleccioná el mes que querés administrar.
              </p>

            </div>

          </div>

          <div className="expenses-hub__period-fields">

            <label>

              <span>Mes</span>

              <select
                value={mes}
                disabled={ocupado}
                onChange={(event) => {

                  setCargandoPeriodo(true);
                  setMontos({});
                  setMes(Number(event.target.value));

                }}
              >

                {MESES.slice(1).map(
                  (nombre, index) => (

                    <option
                      key={nombre}
                      value={index + 1}
                    >

                      {nombre}

                    </option>

                  )
                )}

              </select>

            </label>

            <label>

              <span>Año</span>

              <input
                type="number"
                min="1900"
                max="2100"
                step="1"
                value={anio || ""}
                disabled={ocupado}
                onChange={(event) => {

                  setCargandoPeriodo(true);
                  setMontos({});
                  setAnio(Number(event.target.value));

                }}
              />

            </label>

          </div>

        </article>

        {/* MENSAJES */}

        {(errorUnidades || errorPeriodo || error) && (

          <div
            className="expenses-hub__error"
            role="alert"
          >

            {errorUnidades || errorPeriodo || error}

          </div>

        )}

        {mensaje && (

          <div
            className="units-hub__success"
            role="status"
          >

            <CheckCircle2 size={20} />

            {mensaje}

          </div>

        )}

        {(cargando || cargandoPeriodo) && (

          <LoadingState
            message="Cargando expensas..."
          />

        )}

        {!cargando &&
          !cargandoPeriodo &&
          !errorUnidades &&
          !errorPeriodo && (

          <>

            {/* INDICADORES */}

            <div className="expenses-hub__stats">

              <article className="expenses-hub__stat">

                <Building2 size={21} />

                <span>Unidades</span>

                <strong>
                  {unidades.length}
                </strong>

              </article>

              <article className="expenses-hub__stat expenses-hub__stat--paid">

                <CheckCircle2 size={21} />

                <span>Pagadas</span>

                <strong>
                  {expensasPagadas}
                </strong>

              </article>

              <article className="expenses-hub__stat expenses-hub__stat--pending">

                <Clock3 size={21} />

                <span>Pendientes de pago</span>

                <strong>
                  {expensas.length - expensasPagadas}
                </strong>

              </article>

            </div>

            {/* LISTADO */}

            <div className="expenses-hub__list-heading">

              <div>

                <h2>Importes por unidad</h2>

                <p>
                  {MESES[mes]} {anio}
                </p>

              </div>

              <span className="expenses-hub__count">

                {unidades.length} unidades

              </span>

            </div>

            {unidades.length === 0 ? (

              <article className="units-hub__empty">

                <Building2 size={32} />

                <h3>No hay unidades registradas</h3>

                <p>
                  Primero agregá los departamentos
                  de tu consorcio.
                </p>

                <Link
                  className="finance-hub__back"
                  to={`/consorcios/${id}/unidades`}
                >

                  Administrar unidades

                </Link>

              </article>

            ) : (

              <>

                <div className="expenses-hub__list">

                  {unidades.map((unidad) => {

                    const expensaExistente =
                      expensas.find(
                        (expensa) =>
                          expensa.unidad_id === unidad.id
                      );

                    const pagada =
                      expensaExistente?.estado === "PAGADA";

                    return (

                      <article
                        key={unidad.id}
                        className="expenses-hub__unit"
                      >

                        {/* INFORMACIÓN */}

                        <div className="expenses-hub__unit-info">

                          <div className="expenses-hub__icon">

                            <DoorOpen size={23} />

                          </div>

                          <div>

                            <h3>
                              {unidad.identificador}
                            </h3>

                            <p>

                              {unidad.metros_cuadrados != null
                                ? `${Number(
                                    unidad.metros_cuadrados
                                  ).toLocaleString("es-AR")} m²`
                                : "Unidad funcional"}

                            </p>

                          </div>

                        </div>

                        {/* IMPORTE */}

                        {expensaExistente ? (

                          <div className="expenses-hub__registered">

                            <div className="expenses-hub__amount">

                              <span>Importe registrado</span>

                              <strong>

                                {formatearMoneda(
                                  Number(expensaExistente.monto)
                                )}

                              </strong>

                            </div>

                            {!pagada && <p>Saldo de capital pendiente: <strong>{formatearMoneda(Number(expensaExistente.capital_pendiente ?? expensaExistente.monto))}</strong></p>}
                            <PaymentEvidence key={expensaExistente.id} consorcio={Number(id)} expensa={expensaExistente.id} pagada={pagada} admin onApproved={async () => {
                              setExpensas(await listarExpensas(Number(id), mes, anio));
                              setMensaje("Pago aprobado correctamente.");
                            }} />
                            <div className="expenses-hub__payment">

                              <span
                                className={
                                  pagada
                                    ? "expenses-hub__status expenses-hub__status--paid"
                                    : "expenses-hub__status expenses-hub__status--pending"
                                }
                              >

                                {pagada ? (
                                  <CheckCircle2 size={15} />
                                ) : (
                                  <Clock3 size={15} />
                                )}

                                {pagada
                                  ? "Pagada"
                                  : "Pendiente"}

                              </span>

                              {!pagada && (

                                <button
                                  type="button"
                                  className="expenses-hub__pay-button"
                                  disabled={ocupado}
                                  onClick={() =>
                                    void registrarPago(
                                      expensaExistente.id
                                    )
                                  }
                                >

                                  {pagandoId === expensaExistente.id ? (

                                    <LoaderCircle
                                      size={16}
                                      className="units-hub__spinner"
                                    />

                                  ) : (

                                    <Wallet size={16} />

                                  )}

                                  {pagandoId === expensaExistente.id
                                    ? "Registrando..."
                                    : "Registrar pago del saldo"}

                                </button>

                              )}

                            </div>

                          </div>

                        ) : (

                          <label className="expenses-hub__amount-field">

                            <span>Monto de expensa</span>

                            <div className="expenses-hub__money-input">

                              <span>$</span>

                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                inputMode="decimal"
                                aria-label={`Monto de unidad ${unidad.identificador}`}
                                placeholder="0,00"
                                value={
                                  montos[unidad.id] ?? ""
                                }
                                disabled={ocupado}
                                onChange={(event) =>
                                  cambiarMonto(
                                    unidad.id,
                                    event.target.value
                                  )
                                }
                              />

                            </div>

                          </label>

                        )}

                      </article>

                    );

                  })}

                </div>

                {/* TOTAL */}

                <article className="expenses-hub__total">

                  <div className="expenses-hub__total-main">

                    <div className="expenses-hub__icon">

                      <Calculator size={25} />

                    </div>

                    <div>

                      <span>Total del período</span>

                      <strong>

                        {formatearMoneda(totalPeriodo)}

                      </strong>

                      {totalNuevo > 0 && (

                        <small>

                          Incluye {formatearMoneda(totalNuevo)}
                          {" "}por registrar.

                        </small>

                      )}

                    </div>

                  </div>

                  {unidadesSinExpensa.length > 0 ? (

                    <button
                      type="button"
                      className="units-hub__submit"
                      disabled={ocupado || totalNuevo <= 0}
                      onClick={() =>
                        void guardarExpensas()
                      }
                    >

                      {guardando ? (

                        <LoaderCircle
                          size={19}
                          className="units-hub__spinner"
                        />

                      ) : (

                        <Save size={19} />

                      )}

                      {guardando
                        ? "Guardando..."
                        : "Guardar expensas"}

                    </button>

                  ) : (

                    <span className="expenses-hub__status expenses-hub__status--paid">

                      <CheckCircle2 size={17} />

                      Período cargado

                    </span>

                  )}

                </article>

              </>

            )}

            <footer className="finance-hub__footer">

              <ShieldCheck size={22} />

              <div>

                <strong>
                  Administración transparente
                </strong>

                <p>
                  Los pagos registrados se reflejan
                  en la información económica
                  del consorcio.
                </p>

              </div>

            </footer>

          </>

        )}

      </section>

    </PageContainer>

  );

}

export default ExpensasPage;
