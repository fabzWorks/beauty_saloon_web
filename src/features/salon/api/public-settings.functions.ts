import { createServerFn } from "@tanstack/react-start";

export type PublicSalonSettings = {
  name: string | null;
  social: { instagram: string | null; facebook: string | null };
  staff: { id: string; name: string; title: string; branch: string }[];
};

export const getPublicSalonSettings = createServerFn({ method: "GET" }).handler(
  async (): Promise<PublicSalonSettings> => {
    try {
      const { supabaseAdmin } = await import("@/infrastructure/supabase/client.server");
      const { data, error } = await supabaseAdmin
        .from("salon_settings")
        .select("settings")
        .eq("id", 1)
        .maybeSingle();
      if (error) throw error;
      const settings = data?.settings;
      if (!settings || typeof settings !== "object" || Array.isArray(settings)) {
        return { name: null, social: { instagram: null, facebook: null }, staff: [] };
      }
      const social = settings["social"];
      const staff = Array.isArray(settings["staff"])
        ? settings["staff"].flatMap((member) => {
            if (
              !member ||
              typeof member !== "object" ||
              Array.isArray(member) ||
              member["active"] !== true
            )
              return [];
            const { id, name, title, branch } = member;
            if (typeof id !== "string" || typeof name !== "string" || typeof title !== "string")
              return [];
            return [{ id, name, title, branch: typeof branch === "string" ? branch : "" }];
          })
        : [];
      return {
        name: typeof settings["name"] === "string" ? settings["name"] : null,
        social: {
          instagram:
            social &&
            typeof social === "object" &&
            !Array.isArray(social) &&
            typeof social["instagram"] === "string"
              ? social["instagram"]
              : null,
          facebook:
            social &&
            typeof social === "object" &&
            !Array.isArray(social) &&
            typeof social["facebook"] === "string"
              ? social["facebook"]
              : null,
        },
        staff,
      };
    } catch {
      return { name: null, social: { instagram: null, facebook: null }, staff: [] };
    }
  },
);
