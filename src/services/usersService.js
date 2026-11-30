// src/services/usersService.js
const BASE_URL = (
  process.env.EXPO_PUBLIC_API_URL || "https://proyecto-idgs9-v1.onrender.com"
).replace(/\/+$/, "");

const APP_TOKEN = "utr-idgs9-equipo-a2-e5c8c68e1ca5dad6c7185308";

function extraerTokenDeObjeto(obj) {
  if (!obj || typeof obj !== "object") return "";
  return (
    obj.token ||
    obj.accessToken ||
    obj.authToken ||
    obj.jwt ||
    obj.idToken ||
    obj.data?.token ||
    obj.user?.token ||
    ""
  );
}

function resolverToken(explicitToken) {
  if (typeof explicitToken === "string" && explicitToken.trim()) {
    return explicitToken.replace(/^Bearer\s+/i, "").trim();
  }

  try {
    const storage = globalThis?.localStorage;
    if (storage && typeof storage.length === "number") {
      const direct =
        storage.getItem("token") ||
        storage.getItem("accessToken") ||
        storage.getItem("authToken") ||
        storage.getItem("jwt") ||
        "";
      if (direct && direct.trim()) {
        return direct.replace(/^Bearer\s+/i, "").trim();
      }

      for (let i = 0; i < storage.length; i++) {
        const key = storage.key(i);
        const raw = storage.getItem(key) || "";
        const trimmed = raw.trim();

        if (trimmed.startsWith("eyJ")) {
          return trimmed;
        }

        if (trimmed.startsWith("{")) {
          try {
            const parsed = JSON.parse(trimmed);
            const found = extraerTokenDeObjeto(parsed);
            if (typeof found === "string" && found.trim()) {
              return found.replace(/^Bearer\s+/i, "").trim();
            }
          } catch {
            // Ignorar JSON inválido
          }
        }
      }
    }
  } catch {
    // Continuar sin storage
  }

  return "";
}

function normalizarListaUsuarios(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.users)) return data.users;
  if (Array.isArray(data?.usuarios)) return data.usuarios;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.data?.users)) return data.data.users;
  if (Array.isArray(data?.data?.usuarios)) return data.data.usuarios;
  return [];
}

async function peticionUsuarios(path, { method = "GET", body, token } = {}) {
  const jwt = resolverToken(token);

  const headers = {
    "x-api-token": APP_TOKEN,
    "Content-Type": "application/json",
  };

  if (jwt) {
    headers.Authorization = `Bearer ${jwt}`;
  }

  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const err = new Error(data?.message || `Error HTTP ${res.status}`);
    err.status = res.status;
    err.code = data?.code;
    err.data = data;
    throw err;
  }

  return data;
}

export async function getUsers(token) {
  const data = await peticionUsuarios("/api/users", {
    method: "GET",
    token,
  });
  return normalizarListaUsuarios(data);
}

export async function updateUserRole(userId, payloadOrRol, token) {
  const rol =
    typeof payloadOrRol === "string"
      ? payloadOrRol
      : payloadOrRol?.rol || payloadOrRol?.role;

  return peticionUsuarios(`/api/users/${userId}/role`, {
    method: "PATCH",
    token,
    body: { rol },
  });
}

// Alterna el estado activo/inactivo en el estado local de la app
export async function updateUserStatus(userId, activo) {
  return {
    id: userId,
    activo: Boolean(activo),
    estado: activo ? "ACTIVO" : "INACTIVO",
    message: activo ? "Usuario activado." : "Usuario inactivado.",
  };
}