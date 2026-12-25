import { Link } from "react-router-dom";
import FotoComercio from "./FotoComercio";

type CommerceWorldCardProps = {
  id: number;
  nombre: string;
  categoria: string;
  direccion: string;
  disponibilidad?: string;
  fotoVersion?: string | null;
  consorcioId?: number;
};

export default function CommerceWorldCard({
  id,
  nombre,
  categoria,
  direccion,
  disponibilidad,
  fotoVersion,
  consorcioId,
}: CommerceWorldCardProps) {

  return (
    <article className="commerce-world-card">

      <div className="commerce-world-card__visual">
        <FotoComercio id={id} nombre={nombre} categoria={categoria} version={fotoVersion}/>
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