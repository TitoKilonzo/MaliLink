// Same-origin ("/api") by default: the API serves the web app. VITE_API_URL is only honoured for a split deploy,
// and a localhost value baked in at build time is ignored when the app is not itself running on localhost.
function resolveApiBase(): string {
  const configured = (import.meta.env.VITE_API_URL as string | undefined)?.trim().replace(/\/$/, "");
  if (!configured) return "/api";
  try {
    const host = new URL(configured, window.location.origin).hostname;
    const isLocalTarget = host === "localhost" || host === "127.0.0.1" || host === "[::1]";
    const isLocalPage = ["localhost", "127.0.0.1", "[::1]"].includes(window.location.hostname);
    if (isLocalTarget && !isLocalPage) return "/api";
  } catch { return "/api"; }
  return configured;
}
const API = resolveApiBase();
const TOKEN_KEY = "malilink_access_token";

export type Pagination = { page: number; limit: number; total: number; pages: number; hasNext: boolean; hasPrev: boolean };
export type Paged<T> = { data: T[]; pagination: Pagination };
export type Listing = {
  id: string; price: string; currency: string; status: string; createdAt?: string;
  property: {
    title: string; description: string; type: string; reference: string;
    sizeValue?: string | null; sizeUnit?: string | null; bedrooms?: number | null;
    bathrooms?: number | null; location: { county: string; locality: string }; media?: { storageKey: string }[];
  };
  seller?: { fullName: string; email: string };
};
export type User = { id: string; email: string; fullName: string; roles: string[] };
export type NewListing = {
  title: string; description: string; type: "LAND" | "RESIDENTIAL" | "COMMERCIAL"; county: string; locality: string;
  price: number; sizeValue?: number; sizeUnit?: string; bedrooms?: number; bathrooms?: number;
};

export class ApiError extends Error {
  constructor(message: string, public status: number) { super(message); }
}

export const tokenStore = {
  get: () => { try { return sessionStorage.getItem(TOKEN_KEY); } catch { return null; } },
  set: (t: string) => { try { sessionStorage.setItem(TOKEN_KEY, t); } catch { /* storage unavailable */ } },
  clear: () => { try { sessionStorage.removeItem(TOKEN_KEY); } catch { /* storage unavailable */ } }
};

let onUnauthorized: (() => void) | undefined;
export function setUnauthorizedHandler(fn: () => void) { onUnauthorized = fn; }

async function readJson(response: Response): Promise<any> {
  try { return await response.json(); } catch { return {}; }
}

async function request<T>(path: string, init: RequestInit = {}, fallback = "Request failed."): Promise<T> {
  const token = tokenStore.get();
  const headers: Record<string, string> = { ...(init.body ? { "Content-Type": "application/json" } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) };
  let response: Response;
  try { response = await fetch(`${API}${path}`, { ...init, headers }); }
  catch { throw new ApiError("Cannot reach the server. Check your connection and try again.", 0); }
  const json = await readJson(response);
  if (!response.ok) {
    // An expired or invalid session on an authenticated call: drop it so the app sends the user to sign in.
    if (response.status === 401 && token && !path.startsWith("/auth/login")) { tokenStore.clear(); onUnauthorized?.(); }
    throw new ApiError(json.error?.message ?? fallback, response.status);
  }
  return json as T;
}

const qs = (params: Record<string, string | number | undefined>) => {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== "") q.set(k, String(v));
  const s = q.toString();
  return s ? `?${s}` : "";
};

export const getListings = (p: { page?: number; limit?: number; type?: string; search?: string } = {}) =>
  request<Paged<Listing>>(`/listings${qs(p)}`, {}, "Unable to load properties.");
export const registerAccount = (data: { fullName: string; email: string; password: string; accountType?: "BUYER" | "SELLER" }) =>
  request<{ data: unknown }>("/auth/register", { method: "POST", body: JSON.stringify(data) }, "Registration failed.");
export const login = (data: { email: string; password: string }) =>
  request<{ data: { token: string; user: User } }>("/auth/login", { method: "POST", body: JSON.stringify(data) }, "Sign in failed.").then(r => r.data);
export const getMe = () => request<{ data: User }>("/auth/me").then(r => r.data);
export type Stats = Record<string, number> & { total: number };
export type ListQuery = { page?: number; limit?: number; status?: string; search?: string };
export const getMyListings = (p: ListQuery) => request<Paged<Listing>>(`/listings/mine${qs({ limit: 8, ...p })}`);
export const getMyStats = () => request<{ data: Stats }>("/listings/mine/stats").then(r => r.data);
export const getAdminStats = () => request<{ data: Stats }>("/admin/stats").then(r => r.data);
export const createListing = (data: NewListing) => request<{ data: Listing }>("/listings", { method: "POST", body: JSON.stringify(data) }, "Could not create the listing.");
export const getReviewQueue = (p: ListQuery) => request<Paged<Listing>>(`/admin/listings${qs({ limit: 8, ...p })}`);
export const reviewListing = (id: string, decision: "PUBLISH" | "REJECT") =>
  request<{ data: Listing }>(`/admin/listings/${id}/review`, { method: "PATCH", body: JSON.stringify({ decision }) }, "Could not save the decision.");
