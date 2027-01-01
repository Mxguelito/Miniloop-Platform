import "../../styles/components/marketing-brand.css";
interface BrandHeaderProps {
  tagline?: string;
}


function BrandHeader({
  tagline = "Tu barrio, conectado.",
}: BrandHeaderProps) {

  return (
    <header className="brand-header">

      <div className="brand-header__logo">
        <img src="/auralovi-horizontal-white.svg" width={176} height={39} alt="AURALOVI" />
      </div>

      {tagline && (
        <p className="brand-header__tagline">
          {tagline}
        </p>
      )}

    </header>
  );
}


export default BrandHeader;