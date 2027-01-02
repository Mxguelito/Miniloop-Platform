import "../../styles/components/marketing-brand.css";

interface BrandMarkProps {
  variant?: "symbol" | "horizontal";
  className?: string;
  decorative?: boolean;
}

/** The approved orbital identity, sized by context rather than by a global img rule. */
export default function BrandMark({
  variant = "symbol",
  className = "",
  decorative = false,
}: BrandMarkProps) {
  return (
    <img
      className={`auralovi-mark auralovi-mark--${variant} ${className}`.trim()}
      src={`/auralovi-${variant}-white.svg`}
      alt={decorative ? "" : "AURALOVI"}
      width={variant === "symbol" ? 950 : 2950}
      height={650}
      decoding="async"
    />
  );
}
