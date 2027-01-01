import { Link } from "react-router-dom";
import "../../styles/components/marketing-brand.css";

export default function MarketingBrand({ to = "/" }: { to?: string } = {}) {
  return (
    <Link to={to} className="mlp-brand" aria-label="AURALOVI · Inicio">
      <img src="/auralovi-horizontal-white.svg" alt="" fetchPriority="high" decoding="async" />
    </Link>
  );
}
