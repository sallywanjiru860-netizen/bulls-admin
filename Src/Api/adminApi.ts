import type {
  AdminIdentity,
  AdminCustomer,
  AdminSession,
  CatalogImportResult,
  CatalogPreview,
  DashboardResponse,
  Order,
  Pagination,
  Product,
  ProductInput,
  Storefront,
} from "../Types";

const configuredApiBase = import.meta.env.VITE_API_BASE_URL?.trim().replace(/\/+$/, "");
const apiBase = !configuredApiBase
  ? "/api"
  : configuredApiBase.endsWith("/api")
    ? configuredApiBase
    : `${configuredApiBase}/api`;

async function fetchAdminApi(path: string, options: RequestInit): Promise<Response> {
  try {
    return await fetch(`${apiBase}${path}`, options);
  } catch (requestError) {
    const detail = requestError instanceof Error ? ` ${requestError.message}` : "";
    throw new Error(
      `Could not reach the admin API. Confirm the backend is running and connected to MongoDB.${detail}`,
    );
  }
}

function responseErrorMessage(result: unknown, status: number, fallback: string): string {
  return typeof result === "object" &&
    result !== null &&
    "error" in result &&
    typeof result.error === "object" &&
    result.error !== null &&
    "message" in result.error &&
    typeof result.error.message === "string"
    ? result.error.message
    : `${fallback} (${status}).`;
}

async function readJsonResponse(response: Response): Promise<unknown> {
  const body = await response.text();
  if (!body.trim()) {
    if (!response.ok) {
      throw new Error(
        `The admin API returned an empty error response (HTTP ${response.status}). Confirm the backend is running and connected to MongoDB.`,
      );
    }
    throw new Error("The admin API returned an empty response.");
  }

  try {
    return JSON.parse(body) as unknown;
  } catch {
    if (!response.ok) {
      throw new Error(
        `The admin API returned a non-JSON error response (HTTP ${response.status}). Confirm the backend is running and connected to MongoDB.`,
      );
    }
    throw new Error("The admin API returned invalid JSON. Please try again.");
  }
}

async function request<T>(
  path: string,
  token?: string,
  options: RequestInit = {},
): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body) headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const response = await fetchAdminApi(path, { ...options, headers });
  const result = await readJsonResponse(response);
  if (!response.ok) throw new Error(responseErrorMessage(result, response.status, "The request failed"));
  if (result === null) throw new Error("The admin API returned an empty response.");
  return result as T;
}

async function requestCatalogText<T>(
  path: string,
  token: string,
  body: string,
  format: "csv" | "json",
): Promise<T> {
  const response = await fetchAdminApi(path, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "text/plain",
      "X-Catalog-Format": format,
    },
    body,
  });
  const result = await readJsonResponse(response);
  if (!response.ok) {
    throw new Error(responseErrorMessage(result, response.status, "Catalog request failed"));
  }
  if (result === null) throw new Error("The catalog API returned an empty response.");
  return result as T;
}

function queryString(values: Record<string, string | number | undefined>): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) {
    if (value !== undefined && value !== "") params.set(key, String(value));
  }
  const query = params.toString();
  return query ? `?${query}` : "";
}

export const adminApi = {
  registrationStatus: () =>
    request<{ registrationAvailable: boolean }>("/admin/auth/registration-status"),
  signIn: (email: string, password: string) =>
    request<AdminSession>("/admin/auth/login", undefined, {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  register: (email: string, password: string, registrationCode: string) =>
    request<AdminSession>("/admin/auth/register", undefined, {
      method: "POST",
      body: JSON.stringify({ email, password, registrationCode }),
    }),
  me: (token: string) =>
    request<{ admin: AdminIdentity }>("/admin/auth/me", token),
  dashboard: (token: string, range = 7) =>
    request<DashboardResponse>(`/admin/dashboard${queryString({ range })}`, token),
  customers: (
    token: string,
    query: { page?: number; limit?: number; search?: string },
  ) =>
    request<{ items: AdminCustomer[]; pagination: Pagination }>(
      `/admin/customers${queryString(query)}`,
      token,
    ),
  customerOrders: (
    token: string,
    phone: string,
    query: { page?: number; limit?: number } = {},
  ) =>
    request<{ items: Order[]; pagination: Pagination }>(
      `/admin/customers/${encodeURIComponent(phone)}/orders${queryString(query)}`,
      token,
    ),
  products: (
    token: string,
    query: { page?: number; limit?: number; search?: string; status?: string },
  ) =>
    request<{ items: Product[]; pagination: Pagination }>(
      `/admin/products${queryString({ ...query, sort: "newest" })}`,
      token,
    ),
  createProduct: (token: string, product: ProductInput) =>
    request<{ product: Product }>("/admin/products", token, {
      method: "POST",
      body: JSON.stringify(product),
    }),
  updateProduct: (token: string, id: string, product: ProductInput) =>
    request<{ product: Product }>(`/admin/products/${encodeURIComponent(id)}`, token, {
      method: "PATCH",
      body: JSON.stringify(product),
    }),
  archiveProduct: (token: string, id: string) =>
    request<{ product: Product }>(`/admin/products/${encodeURIComponent(id)}`, token, {
      method: "DELETE",
    }),
  inventory: (
    token: string,
    query: { page?: number; limit?: number; search?: string; stock?: "all" | "low" | "out"; threshold?: number },
  ) =>
    request<{ items: Product[]; pagination: Pagination; lowStockThreshold: number }>(
      `/admin/inventory${queryString(query)}`,
      token,
    ),
  adjustStock: (token: string, id: string, adjustment: number) =>
    request<{ product: Product }>(`/admin/inventory/${encodeURIComponent(id)}`, token, {
      method: "PATCH",
      body: JSON.stringify({ adjustment }),
    }),
  previewCatalog: (token: string, body: string, format: "csv" | "json") =>
    requestCatalogText<CatalogPreview>("/admin/catalog/preview", token, body, format),
  importCatalog: (token: string, items: ProductInput[]) =>
    requestCatalogText<CatalogImportResult>(
      "/admin/catalog/import",
      token,
      JSON.stringify({ items }),
      "json",
    ),
  orders: (
    token: string,
    query: { page?: number; limit?: number; status?: string },
  ) =>
    request<{ items: Order[]; pagination: Pagination }>(
      `/admin/orders${queryString(query)}`,
      token,
    ),
  updateOrder: (
    token: string,
    id: string,
    updates: { status?: Order["status"]; paymentStatus?: "paid" | "refunded" },
  ) =>
    request<{ order: Order }>(`/admin/orders/${encodeURIComponent(id)}`, token, {
      method: "PATCH",
      body: JSON.stringify(updates),
    }),
  storefront: (token: string) =>
    request<{ storefront: Storefront }>("/admin/storefront", token),
  updateStorefront: (
    token: string,
    updates: Partial<Omit<Storefront, "freeDeliveryFromKes" | "siteContent">> & {
      freeDeliveryFromKes?: number | null;
      siteContent?: Storefront["siteContent"];
    },
  ) =>
    request<{ storefront: Storefront }>("/admin/storefront", token, {
      method: "PATCH",
      body: JSON.stringify(updates),
    }),
  uploadMedia: async (token: string, file: File): Promise<{ url: string }> => {
    const response = await fetchAdminApi("/media", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": file.type,
      },
      body: file,
    });
    const result = await readJsonResponse(response);
    if (!response.ok) {
      throw new Error(responseErrorMessage(result, response.status, "Image upload failed"));
    }
    if (
      typeof result !== "object" ||
      result === null ||
      !("url" in result) ||
      typeof result.url !== "string"
    ) {
      throw new Error("The image upload response did not include a URL.");
    }
    return { url: result.url };
  },
};
