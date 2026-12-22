import { useEffect, useState } from "react";
import { obtenerMiPerfil, type Usuario } from "../../services/api";
import UserAvatar from "./UserAvatar";

export default function AccountAvatar() {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  useEffect(() => {
    let active = true;
    obtenerMiPerfil().then(data => { if (active) setUsuario(data); }).catch(() => {});
    return () => { active = false; };
  }, []);
  return <UserAvatar nombre={usuario?.nombre ?? "Mi cuenta"} avatar={usuario?.avatar} size={36} />;
}
