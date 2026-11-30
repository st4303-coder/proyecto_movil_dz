export function extractHttpStatus(err) {
  return Number(
    err?.status ??
      err?.statusCode ??
      err?.response?.status ??
      err?.cause?.status ??
      0
  );
}

export async function handleSecurityError(err, { onUnauthorized, onForbidden, onGeneric }) {
  const status = extractHttpStatus(err);

  if (status === 401) {
    if (typeof onUnauthorized === "function") {
      await onUnauthorized();
    }
    return {
      status: 401,
      message: "401 · Tu sesión expiró o no está autenticada. Inicia sesión nuevamente.",
    };
  }

  if (status === 403) {
    if (typeof onForbidden === "function") {
      await onForbidden();
    }
    return {
      status: 403,
      message: "403 · Acceso prohibido. Se requiere rol ADMIN para realizar esta acción.",
    };
  }

  return {
    status,
    message:
      typeof onGeneric === "function"
        ? onGeneric(err)
        : err?.message || "Ocurrió un error al procesar la solicitud.",
  };
}