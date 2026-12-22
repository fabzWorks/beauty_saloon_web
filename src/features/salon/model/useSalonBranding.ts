import { useQuery } from "@tanstack/react-query";
import { apiRequest, getActiveTenantSlug, PUBLIC_DATA_REFRESH_MS } from "@/infrastructure/api/client";
import { SALON } from "@/features/salon/model/config";

export type SalonBranding = {
  name: string | null;
  logo_url: string | null;
  social: { instagram: string | null; facebook: string | null };
  staff: { id: string; name: string; title: string; branch_id?: string; branch?: string }[];
};

export function useSalonBranding() {
  const tenantSlug = getActiveTenantSlug();
  const query = useQuery({
    queryKey: ["public-salon-settings", tenantSlug],
    queryFn: () => apiRequest<{ data: SalonBranding }>("/api/public/settings").then((r) => r.data),
    staleTime: 60_000,
    refetchInterval: PUBLIC_DATA_REFRESH_MS,
  });
  return {
    ...query,
    tenantSlug,
    salonName: query.data?.name || (tenantSlug === "lush-beauty-salon" ? SALON.name : "Beauty Salon"),
    logoUrl: query.data?.logo_url || null,
  };
}
