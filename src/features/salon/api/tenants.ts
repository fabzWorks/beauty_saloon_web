import { apiRequest } from "@/infrastructure/api/client";

export type SalonWorkspace = {
  id: string;
  slug: string;
  name: string;
  role: "owner" | "admin" | "staff";
  status: "active" | "invited" | "disabled";
  tenant: { id: string; slug: string; name: string; status: string };
  subscription: {
    status: "trialing" | "active" | "past_due" | "paused" | "cancelled" | "grandfathered";
    plan_code: string;
    trial_ends_at: string | null;
    current_period_ends_at: string | null;
  } | null;
};

export const MY_SALONS_QUERY_KEY = ["my-salon-workspaces"] as const;

export async function createSalonWorkspace(input: { name: string; slug: string }) {
  return apiRequest<{ data: { id: string; name: string; slug: string; subscription_status: string; trial_ends_at: string } }>(
    "/api/auth/salons",
    { method: "POST", body: JSON.stringify(input) },
  );
}

export async function fetchMySalons() {
  const result = await apiRequest<{ data: SalonWorkspace[] }>("/api/auth/salons/mine");
  return result.data;
}
