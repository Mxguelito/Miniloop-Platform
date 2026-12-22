import { Link } from "react-router-dom";
import infinity3d from "../../assets/landing/miniloop-infinity-3d.webp";
import "../../styles/components/marketing-brand.css";

export default function MarketingBrand() {
  return (
    <Link to="/" className="mlp-brand">
      <img src={infinity3d} alt="" fetchPriority="high" decoding="async" />
      <span>miniloop<span>.</span></span>
    </Link>
  );
}
