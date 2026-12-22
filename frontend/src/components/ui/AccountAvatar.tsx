import { useEffect, useState } from "react";
import { obtenerMiPerfil, type Usuario } from "../../services/api";
import UserAvatar from "./UserAvatar";

export default function AccountAvatar() {
  const [usuario, setUsuario] = useState<Usuario | null>(() => {
    try { return localStorage.getItem("access_token") ? JSON.parse(localStorage.getItem("usuario") ?? "null") : null; } catch { return null; }
  });
  useEffect(() => {
    let active = true;
    const token = localStorage.getItem("access_token");
    obtenerMiPerfil().then(data => { if (active && token === localStorage.getItem("access_token")) { setUsuario(data); localStorage.setItem("usuario", JSON.stringify(data)); } }).catch(() => {});
    return () => { active = false; };
  }, []);
  return <UserAvatar nombre={usuario?.nombre ?? "Mi cuenta"} avatar={usuario?.avatar} size={36} />;
}
