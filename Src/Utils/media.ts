const configuredApiBase = import.meta.env.VITE_API_BASE_URL?.trim().replace(/\/+$/, "");
const apiBase = !configuredApiBase
  ? "/api"
  : configuredApiBase.endsWith("/api")
    ? configuredApiBase
    : `${configuredApiBase}/api`;

export function resolveAdminMediaUrl(value: string): string {
  if (!value.startsWith("/api/media/")) return value;
  return apiBase.endsWith("/api")
    ? `${apiBase}${value.slice("/api".length)}`
    : `${apiBase}${value}`;
}
