
import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";

import { obtenerMiPerfil } from "../services/api";

type SuperAdminRouteProps = {
  children: React.ReactNode;
};

export default function SuperAdminRoute({
  children,
}: SuperAdminRouteProps) {
  const [autorizado, setAutorizado] = useState<boolean | null>(
    null
  );
  const [autenticado, setAutenticado] = useState(true);

  useEffect(() => {
    let activo = true;

    async function verificarAcceso() {
      try {
        const usuario = await obtenerMiPerfil();

        if (activo) {
          setAutorizado(
            usuario.rol_global === "SUPER_ADMIN" &&
            usuario.estado === "ACTIVO"
          );
        }
      } catch {
        if (activo) {
          setAutenticado(false);
        }
      }
    }

    verificarAcceso();

    return () => {
      activo = false;
    };
  }, []);

  if (!autenticado) {
    return <Navigate to="/login" replace />;
  }

  if (autorizado === null) {
    return <p>Verificando permisos...</p>;
  }

  if (!autorizado) {
    return <Navigate to="/app" replace />;
  }

  return <>{children}</>;
}
