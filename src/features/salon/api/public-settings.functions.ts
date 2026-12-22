import { createServerFn } from "@tanstack/react-start";

export type PublicSalonSettings = {
  name: string | null;
  logo_url: string | null;
  social: { instagram: string | null; facebook: string | null };
  staff: { id: string; name: string; title: string; branch: string }[];
};

export const getPublicSalonSettings = createServerFn({ method: "GET" })
  .inputValidator((input: { tenantSlug: string }) => input)
  .handler(async ({ data: input }): Promise<PublicSalonSettings> => {
    try {
      const base = import.meta.env.VITE_API_BASE_URL || process.env["API_BASE_URL"] || process.env["VITE_API_BASE_URL"] || "http://localhost:4000";
      const response = await fetch(`${base}/api/public/settings`, { headers: { "x-salon-slug": input.tenantSlug } });
      if (!response.ok) throw new Error("API request failed");
      return (await response.json() as {data: PublicSalonSettings}).data;
    } catch {
      return { name: null, logo_url: null, social: { instagram: null, facebook: null }, staff: [] };
    }
  });
