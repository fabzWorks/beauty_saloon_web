import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, Save, UserRound, UserRoundX } from "lucide-react";
import { supabase } from "@/infrastructure/supabase/client";
import type { Json } from "@/infrastructure/supabase/types";
import { SalonLoader } from "@/shared/components/SalonLoader";

type SalonStaff = {
  id: string;
  name: string;
  title: string;
  phone: string;
  branch: string;
  active: boolean;
};

const EMPTY_STAFF: Omit<SalonStaff, "id"> = {
  name: "",
  title: "",
  phone: "",
  branch: "",
  active: true,
};

function parseStaff(value: Json | undefined): SalonStaff[] {
  if (!value || typeof value !== "object" || Array.isArray(value)) return [];
  const rows = value["staff"];
  if (!Array.isArray(rows)) return [];
  return rows.filter(
    (row): row is SalonStaff =>
      typeof row === "object" &&
      row !== null &&
      !Array.isArray(row) &&
      typeof row["id"] === "string" &&
      typeof row["name"] === "string" &&
      typeof row["title"] === "string" &&
      typeof row["phone"] === "string" &&
      typeof row["branch"] === "string" &&
      typeof row["active"] === "boolean",
  );
}

export function StaffSection() {
  const queryClient = useQueryClient();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_STAFF);
  const [errorMessage, setErrorMessage] = useState("");
  const settingsQuery = useQuery({
    queryKey: ["admin-salon-settings"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("salon_settings")
        .select("settings")
        .eq("id", 1)
        .maybeSingle();
      if (error) throw error;
      return data?.settings;
    },
  });
  const staff = useMemo(() => parseStaff(settingsQuery.data), [settingsQuery.data]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      const member = {
        id: editingId ?? crypto.randomUUID(),
        ...form,
        name: form.name.trim(),
        title: form.title.trim(),
        phone: form.phone.trim(),
        branch: form.branch.trim(),
      };
      if (!member.name || !member.title) throw new Error("Enter a staff name and job title.");
      const { data, error } = await supabase
        .from("salon_settings")
        .select("settings")
        .eq("id", 1)
        .maybeSingle();
      if (error) throw error;
      const current =
        data?.settings && typeof data.settings === "object" && !Array.isArray(data.settings)
          ? (data.settings as Record<string, Json>)
          : {};
      const currentStaff = parseStaff(data?.settings);
      const nextStaff = editingId
        ? currentStaff.map((item) => (item.id === editingId ? member : item))
        : [member, ...currentStaff];
      const { error: saveError } = await supabase
        .from("salon_settings")
        .upsert(
          { id: 1, settings: { ...current, staff: nextStaff } as Json },
          { onConflict: "id" },
        );
      if (saveError) throw saveError;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["admin-salon-settings"] });
      await queryClient.invalidateQueries({ queryKey: ["public-salon-settings"] });
      setForm(EMPTY_STAFF);
      setEditingId(null);
      setErrorMessage("");
    },
    onError: (error) => setErrorMessage(error.message),
  });

  const removeMutation = useMutation({
    mutationFn: async (id: string) => {
      const { data, error } = await supabase
        .from("salon_settings")
        .select("settings")
        .eq("id", 1)
        .maybeSingle();
      if (error) throw error;
      const current =
        data?.settings && typeof data.settings === "object" && !Array.isArray(data.settings)
          ? (data.settings as Record<string, Json>)
          : {};
      const { error: saveError } = await supabase
        .from("salon_settings")
        .upsert(
          {
            id: 1,
            settings: {
              ...current,
              staff: parseStaff(data?.settings).filter((item) => item.id !== id),
            } as Json,
          },
          { onConflict: "id" },
        );
      if (saveError) throw saveError;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-salon-settings"] }),
    onError: (error) => setErrorMessage(error.message),
  });

  function edit(member: SalonStaff) {
    setEditingId(member.id);
    setForm({
      name: member.name,
      title: member.title,
      phone: member.phone,
      branch: member.branch,
      active: member.active,
    });
    setErrorMessage("");
  }

  function resetForm() {
    setEditingId(null);
    setForm(EMPTY_STAFF);
    setErrorMessage("");
  }

  if (settingsQuery.isLoading) return <SalonLoader message="Loading salon staff" />;
  if (settingsQuery.isError) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        Could not load staff: {settingsQuery.error.message}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1400px] space-y-6">
      <div>
        <p className="text-sm font-medium text-[#9A8B70]">Management</p>
        <h1 className="mt-1 text-3xl font-semibold text-[#29483D]">Salon Staff</h1>
        <p className="mt-2 text-sm text-[#89938C]">
          Maintain the staff directory and branch assignments used by the salon.
        </p>
      </div>
      <form
        className="grid gap-4 rounded-2xl border border-[#E9EDE8] bg-white p-5 shadow-sm sm:grid-cols-2 lg:grid-cols-4"
        onSubmit={(event) => {
          event.preventDefault();
          saveMutation.mutate();
        }}
      >
        {(["name", "title", "phone", "branch"] as const).map((key) => (
          <label key={key} className="text-sm font-medium capitalize text-[#29483D]">
            {key === "title" ? "Job title" : key}
            <input
              value={form[key]}
              onChange={(event) => setForm((old) => ({ ...old, [key]: event.target.value }))}
              className="mt-2 min-h-11 w-full rounded-xl border border-[#DDE4DD] px-3 font-normal outline-none focus:border-[#29483D]"
              placeholder={
                key === "title"
                  ? "Senior stylist"
                  : key === "branch"
                    ? "Optional branch"
                    : `Staff ${key}`
              }
            />
          </label>
        ))}
        <label className="flex items-center gap-2 text-sm text-[#29483D] sm:col-span-2">
          <input
            type="checkbox"
            checked={form.active}
            onChange={(event) => setForm((old) => ({ ...old, active: event.target.checked }))}
          />
          Active staff member
        </label>
        {errorMessage && (
          <p role="alert" className="text-sm text-red-700 sm:col-span-2 lg:col-span-4">
            {errorMessage}
          </p>
        )}
        <div className="flex gap-2 sm:col-span-2 lg:col-span-4">
          <button
            type="submit"
            disabled={saveMutation.isPending}
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#29483D] px-5 text-sm font-medium text-white disabled:opacity-60"
          >
            {saveMutation.isPending ? (
              <SalonLoader variant="inline" message="Saving staff" />
            ) : editingId ? (
              <Save className="size-4" />
            ) : (
              <Plus className="size-4" />
            )}
            {editingId ? "Save staff changes" : "Add staff member"}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="min-h-11 rounded-full border border-[#DDE4DD] px-5 text-sm"
            >
              Cancel
            </button>
          )}
        </div>
      </form>
      {removeMutation.isError && (
        <p role="alert" className="text-sm text-red-700">
          Could not remove staff member: {removeMutation.error.message}
        </p>
      )}
      {staff.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#CDD8CD] bg-white p-10 text-center text-sm text-[#89938C]">
          No staff records yet. Add the salon team above.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {staff.map((member) => (
            <article
              key={member.id}
              className="rounded-2xl border border-[#E9EDE8] bg-white p-5 shadow-sm"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="flex size-11 items-center justify-center rounded-xl bg-[#EAF0EB] text-[#29483D]">
                    <UserRound className="size-5" />
                  </span>
                  <div>
                    <h2 className="font-semibold text-[#29483D]">{member.name}</h2>
                    <p className="text-sm text-[#89938C]">{member.title}</p>
                  </div>
                </div>
                <span
                  className={`rounded-full px-2.5 py-1 text-xs ${member.active ? "bg-emerald-50 text-emerald-700" : "bg-gray-100 text-gray-600"}`}
                >
                  {member.active ? "Active" : "Inactive"}
                </span>
              </div>
              <div className="mt-4 space-y-1 text-sm text-[#68766D]">
                {member.phone && <p>{member.phone}</p>}
                {member.branch && <p>{member.branch}</p>}
              </div>
              <div className="mt-5 flex gap-2 border-t border-[#EEF0EC] pt-4">
                <button
                  type="button"
                  onClick={() => edit(member)}
                  className="inline-flex min-h-9 items-center gap-2 rounded-lg px-3 text-sm hover:bg-[#F5F7F4]"
                >
                  <Pencil className="size-4" /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => removeMutation.mutate(member.id)}
                  disabled={removeMutation.isPending}
                  className="inline-flex min-h-9 items-center gap-2 rounded-lg px-3 text-sm text-red-600 hover:bg-red-50 disabled:opacity-50"
                >
                  <UserRoundX className="size-4" /> Remove
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
