import { API_URL } from "./client";

// =========================
// USUARIOS
// =========================

export interface UsuarioCreate {  nombre: string;  email: string;  password: string;}

export interface Usuario {
  avatar?: string | null;
  id: number;
  nombre: string;
  email: string;
  estado: string;
  rol_global?: string | null;
}

export async function crearUsuario(  data: UsuarioCreate): Promise<Usuario> {
  const response = await fetch(`${API_URL}/usuarios`,
     {
    method: "POST",
    headers:
     {
      "Content-Type": "application/json",
     },
    body: JSON.stringify(data),
    });

  if (!response.ok)
    {
    const error = await response.json();

    throw new Error(
      error.detail || "Error al crear usuario"
    );
   }

  return response.json();
}

// =========================
// OBTENER MI PERFIL
// =========================

export async function obtenerMiPerfil(): Promise<Usuario> {
  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("Tenés que iniciar sesión");
  }

  const response = await fetch(
    `${API_URL}/usuarios/me`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (!response.ok) {
    const error = await response.json();

    throw new Error(
      error.detail || "Error al cargar tu perfil"
    );
  }

  return response.json();
}

export interface UsuarioUpdate {
  nombre: string;
  email: string;
}

// =========================
// ACTUALIZAR MI PERFIL
// =========================

export async function actualizarMiPerfil(
  data: UsuarioUpdate
): Promise<Usuario> {
  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("Tenés que iniciar sesión");
  }

  const response = await fetch(
    `${API_URL}/usuarios/me`,
    {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    }
  );

  if (!response.ok) {
    const error = await response.json();

    throw new Error(
      error.detail || "Error al actualizar tu perfil"
    );
  }

  return response.json();
}

export async function cambiarAvatar(archivo?: File): Promise<Usuario> {
  const token = localStorage.getItem("access_token");
  if (!token) throw new Error("Tenés que iniciar sesión");
  const body = new FormData();
  if (archivo) body.append("archivo", archivo);
  const response = await fetch(`${API_URL}/usuarios/me/avatar`, {
    method: archivo ? "PUT" : "DELETE",
    headers: { Authorization: `Bearer ${token}` },
    body: archivo ? body : undefined,
  });
  if (!response.ok) {
    const error = await response.json();
    throw new Error(typeof error.detail === "string" ? error.detail : "No se pudo actualizar la foto");
  }
  const usuario: Usuario = await response.json();
  localStorage.setItem("usuario", JSON.stringify(usuario));
  return usuario;
}

