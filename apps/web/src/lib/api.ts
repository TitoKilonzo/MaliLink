const API = import.meta.env.VITE_API_URL ?? "http://localhost:4000/api";
export type Listing = {
  id: string; price: string; currency: string; status: string;
  property: {
    title: string; description: string; type: string; reference: string;
    sizeValue?: string | null; sizeUnit?: string | null; bedrooms?: number | null;
    bathrooms?: number | null; location: { county: string; locality: string };
  };
};
export async function getListings(): Promise<Listing[]> {
  const response = await fetch(`${API}/listings?limit=12`);
  if (!response.ok) throw new Error("Unable to load properties.");
  const json = await response.json();
  return json.data as Listing[];
}
export async function registerAccount(data: { fullName: string; email: string; password: string }) {
  const response = await fetch(`${API}/auth/register`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data)
  });
  const json = await response.json();
  if (!response.ok) throw new Error(json.error?.message ?? "Registration failed.");
  return json.data;
}
export async function login(data: { email: string; password: string }) {
  const response = await fetch(`${API}/auth/login`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data)
  });
  const json = await response.json();
  if (!response.ok) throw new Error(json.error?.message ?? "Sign in failed.");
  return json.data;
}
