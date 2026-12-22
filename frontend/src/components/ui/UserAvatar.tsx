import "../../styles/components/user-avatar.css";

export default function UserAvatar({ nombre, avatar, size = 44 }: {
  nombre: string; avatar?: string | null; size?: number;
}) {
  const iniciales = nombre.trim().split(/\s+/).slice(0, 2).map(n => n.charAt(0).toUpperCase()).join("") || "?";
  return <span className="user-avatar" style={{ width: size, height: size }} aria-hidden="true">
    {avatar ? <img src={`data:image/webp;base64,${avatar}`} alt="" decoding="async" /> : iniciales}
  </span>;
}
