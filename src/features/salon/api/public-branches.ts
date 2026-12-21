import { SALON } from "@/features/salon/model/config";
import { apiRequest } from "@/infrastructure/api/client";

export type PublicBranch = {
  id: string;
  name: string;
  address: string;
  phone: string;
  phoneHref: string;
  mapDirections: string;
  mapEmbed: string;
  hours: string;
  whatsapp: string;
  email: string;
};

export const PUBLIC_BRANCHES_QUERY_KEY = ["public-branches"] as const;

export async function fetchPublicBranches(): Promise<PublicBranch[]> {
  const {data} = await apiRequest<{data: {id: string; name: string; address: string; phone: string; phone_href: string | null; map_directions: string | null; map_embed: string | null; hours: string | null; whatsapp: string; email: string}[]}>('/api/public/branches');

  return data.map((branch) => ({
    id: branch.id,
    name: branch.name,
    address: branch.address,
    phone: branch.phone,
    phoneHref: branch.phone_href || `tel:${branch.phone.replace(/\s/g, "")}`,
    mapDirections:
      branch.map_directions ||
      `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(branch.address)}`,
    mapEmbed:
      branch.map_embed ||
      `https://www.google.com/maps?q=${encodeURIComponent(branch.address)}&output=embed`,
    hours: branch.hours || SALON.hours,
    whatsapp: branch.whatsapp || SALON.whatsapp,
    email: branch.email || SALON.email,
  }));
}

export const FALLBACK_PUBLIC_BRANCHES: PublicBranch[] = SALON.branches.map(
  (branch, index) => ({
    id: `fallback-${index}`,
    name: branch.name,
    address: branch.address,
    phone: branch.phone,
    phoneHref: branch.phoneHref,
    mapDirections: branch.mapDirections,
    mapEmbed: `https://www.google.com/maps?q=${encodeURIComponent(branch.address)}&output=embed`,
    hours: SALON.hours,
    whatsapp: SALON.whatsapp,
    email: SALON.email,
  }),
);
