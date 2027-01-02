import "../../styles/components/marketing-brand.css";
import { Link } from "react-router-dom";

interface BrandHeaderProps {
  tagline?: string;
}

function BrandHeader({
  tagline = "Tu barrio, conectado.",
}: BrandHeaderProps) {
  return (
    <div className="auth-brand">

      <Link
        to="/"
        className="auth-brand__link"
        aria-label="Ir al inicio de AURALOVI"
      >
        <span className="auth-brand__name">
          <img src="/auralovi-horizontal-white.svg" width={176} height={39} alt="AURALOVI" />
        </span>
      </Link>

      <p className="auth-brand__tagline">
        {tagline}
      </p>

    </div>
  );
}

export default BrandHeader;