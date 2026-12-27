import { API_URL } from "./client";
import type { Usuario } from "./users";

// =========================
// AUTH
// =========================

export interface LoginRequest {
  email: string;
  password: string;
  codigo_mfa?: string;
}

export interface LoginResponse {
  access_token: string;
  token_type: string;
  usuario: Usuario;
}

export async function loginUsuario(
  data: LoginRequest
): Promise<LoginResponse> {
  const response = await fetch(`${API_URL}/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const error = await response.json();

    throw new Error(
      error.detail || "Error al iniciar sesión"
    );
  }

  return response.json();
}

export async function revocarMisSesiones(token: string): Promise<void> {
  const response = await fetch(`${API_URL}/auth/revocar-sesiones`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) throw new Error("No pudimos confirmar el cierre de todas las sesiones. Volvé a iniciar sesión si el problema continúa.");
}
