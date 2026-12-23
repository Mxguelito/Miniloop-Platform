import { Link } from "react-router-dom";
import kiosco3d from "../../assets/comercios/kiosco-3d.webp";
import comercio3d from "../../assets/comercios/comercio-3d.webp";
import panaderia3d from "../../assets/comercios/panaderia-3d.webp";

type CommerceWorldCardProps = {
  id: number;
  nombre: string;
  categoria: string;
  direccion: string;
  disponibilidad?: string;
  consorcioId?: number;
};

export default function CommerceWorldCard({
  id,
  nombre,
  categoria,
  direccion,
  disponibilidad,
  consorcioId,
}: CommerceWorldCardProps) {

    const imagenesPorCategoria: Record<string, string> = {
  kiosco: kiosco3d,
  panaderia: panaderia3d,
  "panadería": panaderia3d,
};

const categoriaNormalizada = categoria
  .trim()
  .toLowerCase();

const imagen =
  imagenesPorCategoria[categoriaNormalizada] ??
  comercio3d;
  return (
    <article className="commerce-world-card">

      <div className="commerce-world-card__visual">
  <img
    loading="lazy"
    decoding="async"
    src={imagen}
    alt=""
    className="commerce-world-card__image"
    aria-hidden="true"
  />
</div>

      <div className="commerce-world-card__content">

        <span className="commerce-world-card__category">
          {categoria}
        </span>

        <h3 className="commerce-world-card__title">
          {nombre}
        </h3>

        <p className="commerce-world-card__address">
          <span aria-hidden="true">📍</span>
          {direccion}
        </p>

        {disponibilidad && <p className={`comunidad-comercial__estado ${disponibilidad !== "RECIBIENDO_PEDIDOS" ? "comunidad-comercial__estado--pausado" : ""}`}>{disponibilidad === "RECIBIENDO_PEDIDOS" ? "Recibiendo pedidos" : "Pedidos pausados"}</p>}
      </div>

      <Link
  to={`/comercios/${id}`}
  state={consorcioId ? { consorcioId } : undefined}
  className="commerce-world-card__button"
>
  <span aria-hidden="true">▶</span>
  ENTRAR
</Link>

    </article>
  );
}