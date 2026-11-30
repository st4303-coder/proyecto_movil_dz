// src/services/authUsersService.js (React Native / Expo)
const BASE_URL = (
  process.env.EXPO_PUBLIC_API_URL || "https://proyecto-idgs9-v1.onrender.com"
).replace(/\/+$/, "");

const APP_TOKEN = "utr-idgs9-equipo-a2-e5c8c68e1ca5dad6c7185308";

async function mobileRequest(path, { method = "GET", body, authToken, requireAuth = true } = {}) {
  const headers = {
    "x-api-token": APP_TOKEN,
    "Content-Type": "application/json",
  };

  if (requireAuth && authToken) {
    headers.Authorization = `Bearer ${authToken}`;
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

export function registerMobileUser({ nombre, matricula, email, password, rol = "USER" }) {
  return mobileRequest("/api/auth/register", {
    method: "POST",
    requireAuth: false,
    body: { nombre, matricula, email, password, rol },
  });
}

export function loginMobileUser({ email, password }) {
  return mobileRequest("/api/auth/login", {
    method: "POST",
    requireAuth: false,
    body: { email, password },
  });
}

export async function fetchMobileUsers(authToken) {
  const data = await mobileRequest("/api/users", {
    method: "GET",
    authToken,
    requireAuth: true,
  });
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.users)) return data.users;
  if (Array.isArray(data?.data)) return data.data;
  return [];
}

export function updateMobileUserRole(userId, rol, authToken) {
  return mobileRequest(`/api/users/${userId}/role`, {
    method: "PATCH",
    authToken,
    requireAuth: true,
    body: { rol },
  });
}