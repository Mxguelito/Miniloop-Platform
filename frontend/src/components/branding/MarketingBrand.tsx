import { Link } from "react-router-dom";
import "../../styles/components/marketing-brand.css";

export default function MarketingBrand({ to = "/", variant = "default" }: { to?: string; variant?: "default" | "auth" } = {}) {
  return (
    <Link to={to} className={variant === "auth" ? "mlp-brand mlp-brand--auth" : "mlp-brand"} aria-label="AURALOVI · Inicio">
      <img src="/auralovi-horizontal-white.svg" alt="" fetchPriority="high" decoding="async" />
    </Link>
  );
}
