import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, Save, UserRound, UserRoundX } from "lucide-react";
import { apiRequest } from "@/infrastructure/api/client";
import { SalonLoader } from "@/shared/components/SalonLoader";
import { SalonImageUpload } from "@/shared/components/SalonImageUpload";
import { getActiveTenantSlug } from "@/infrastructure/api/client";

type SalonStaff = {
  id: string;
  branch_id: string;
  name: string;
  title: string;
  image_url: string | null;
  phone: string;
  is_active: boolean;
  sort_order: number;
};

type StaffForm = {
  name: string;
  title: string;
  image_url: string;
  phone: string;
  branch_id: string;
  is_active: boolean;
};

const EMPTY_STAFF: StaffForm = {
  name: "",
  title: "",
  image_url: "",
  phone: "",
  branch_id: "",
  is_active: true,
};
const JOB_TITLES = [
  "Salon Manager",
  "Branch Manager",
  "Senior Stylist",
  "Hair Stylist",
  "Makeup Artist",
  "Bridal Makeup Artist",
  "Beautician",
  "Skin Therapist",
  "Nail Technician",
  "Receptionist",
  "Assistant",
  "Other",
];

function isPakistaniMobile(value: string) {
  if (!value.trim()) return true;
  let digits = value.replace(/\D/g, "");
  if (digits.startsWith("0092")) digits = digits.slice(4);
  else if (digits.startsWith("92")) digits = digits.slice(2);
  if (digits.startsWith("0")) digits = digits.slice(1);
  return /^3\d{9}$/.test(digits);
}

export function StaffSection() {
  const queryClient = useQueryClient();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_STAFF);
  const [errorMessage, setErrorMessage] = useState("");
  const branchesQuery = useQuery({
    queryKey: ["admin-staff-branches"],
    queryFn: async () => {
      const { data } = await apiRequest<{ data: { id: string; name: string; is_active: boolean }[] }>("/api/admin/branches");
      return data;
    },
  });
  const staffQuery = useQuery({
    queryKey: ["admin-staff"],
    queryFn: async () => {
      const { data } = await apiRequest<{ data: SalonStaff[] }>("/api/admin/staff");
      return data;
    },
  });
  const staff = staffQuery.data ?? [];

  const saveMutation = useMutation({
    mutationFn: async () => {
      const member = {
        name: form.name.trim(),
        title: form.title.trim(),
        image_url: form.image_url || null,
        phone: form.phone.trim(),
        branch_id: form.branch_id,
        is_active: form.is_active,
        sort_order: editingId
          ? (staff.find((item) => item.id === editingId)?.sort_order ?? 0)
          : staff.length,
      };
      if (!member.name || !member.title) throw new Error("Enter a staff name and choose a job title.");
      if (!isPakistaniMobile(form.phone)) throw new Error("Enter a valid Pakistani mobile number, such as 03001234567 or +923001234567.");
      if (!member.branch_id) throw new Error("Select the branch this staff member works at.");
      if (editingId) {
        await apiRequest(`/api/admin/staff/${encodeURIComponent(editingId)}`, {
          method: "PATCH",
          body: JSON.stringify(member),
        });
      } else {
        await apiRequest("/api/admin/staff", {
          method: "POST",
          body: JSON.stringify(member),
        });
      }
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["admin-staff"] });
      await queryClient.invalidateQueries({ queryKey: ["public-branch-staff"] });
      setForm(EMPTY_STAFF);
      setEditingId(null);
      setErrorMessage("");
    },
    onError: (error) => setErrorMessage(error.message),
  });

  const removeMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest(`/api/admin/staff/${encodeURIComponent(id)}`, { method: "DELETE" });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["admin-staff"] });
      await queryClient.invalidateQueries({ queryKey: ["public-branch-staff"] });
    },
    onError: (error) => setErrorMessage(error.message),
  });

  function edit(member: SalonStaff) {
    setEditingId(member.id);
    setForm({
      name: member.name,
      title: member.title,
      image_url: member.image_url ?? "",
      phone: member.phone,
      branch_id: member.branch_id,
      is_active: member.is_active,
    });
    setErrorMessage("");
  }

  function resetForm() {
    setEditingId(null);
    setForm(EMPTY_STAFF);
    setErrorMessage("");
  }

  if (staffQuery.isLoading || branchesQuery.isLoading) return <SalonLoader message="Loading salon staff" />;
  if (staffQuery.isError) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        Could not load staff: {staffQuery.error.message}
      </div>
    );
  }
  if (branchesQuery.isError) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        Could not load branches for staff assignment: {branchesQuery.error.message}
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
        <label className="text-sm font-medium text-[#29483D]">
          Name
          <input value={form.name} onChange={(event) => setForm((old) => ({ ...old, name: event.target.value }))}
            className="mt-2 min-h-11 w-full rounded-xl border border-[#DDE4DD] px-3 font-normal outline-none focus:border-[#29483D]" placeholder="Staff name" />
        </label>
        <label className="text-sm font-medium text-[#29483D]">
          Job title
          <select required value={JOB_TITLES.includes(form.title) ? form.title : form.title ? "Other" : ""}
            onChange={(event) => setForm((old) => ({ ...old, title: event.target.value }))}
            className="mt-2 min-h-11 w-full rounded-xl border border-[#DDE4DD] bg-white px-3 font-normal outline-none focus:border-[#29483D]">
            <option value="">Choose job title</option>
            {JOB_TITLES.map((title) => <option key={title} value={title}>{title}</option>)}
            {form.title && !JOB_TITLES.includes(form.title) && <option value={form.title}>{form.title}</option>}
          </select>
        </label>
        <label className="text-sm font-medium text-[#29483D]">
          Phone
          <input type="tel" inputMode="tel" autoComplete="tel" maxLength={24}
            value={form.phone} onChange={(event) => setForm((old) => ({ ...old, phone: event.target.value }))}
            className="mt-2 min-h-11 w-full rounded-xl border border-[#DDE4DD] px-3 font-normal outline-none focus:border-[#29483D]"
            placeholder="03001234567 or +923001234567" aria-describedby="staff-phone-help" />
          <span id="staff-phone-help" className="mt-1 block text-xs font-normal text-[#89938C]">Pakistani mobile number; optional.</span>
        </label>
        <label className="text-sm font-medium text-[#29483D]">
          Branch
          <select
            required
            value={form.branch_id}
            onChange={(event) => setForm((old) => ({ ...old, branch_id: event.target.value }))}
            className="mt-2 min-h-11 w-full rounded-xl border border-[#DDE4DD] bg-white px-3 font-normal outline-none focus:border-[#29483D]"
          >
            <option value="">Choose branch</option>
            {(branchesQuery.data ?? []).filter((branch) => branch.is_active).map((branch) => (
              <option key={branch.id} value={branch.id}>{branch.name}</option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-2 text-sm text-[#29483D] sm:col-span-2">
          <input
            type="checkbox"
            checked={form.is_active}
            onChange={(event) => setForm((old) => ({ ...old, is_active: event.target.checked }))}
          />
          Active staff member
        </label>
        <div className="sm:col-span-2 lg:col-span-4">
          <SalonImageUpload tenantSlug={getActiveTenantSlug()} folder="staff" label="Staff Profile Image"
            value={form.image_url} onChange={(url) => setForm((old) => ({ ...old, image_url: url }))} />
        </div>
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
                  <span className="flex size-11 items-center justify-center overflow-hidden rounded-xl bg-[#EAF0EB] text-[#29483D]">
                    {member.image_url ? <img src={member.image_url} alt={member.name} className="size-full object-cover" /> : <UserRound className="size-5" />}
                  </span>
                  <div>
                    <h2 className="font-semibold text-[#29483D]">{member.name}</h2>
                    <p className="text-sm text-[#89938C]">{member.title}</p>
                  </div>
                </div>
                <span
                  className={`rounded-full px-2.5 py-1 text-xs ${member.is_active ? "bg-emerald-50 text-emerald-700" : "bg-gray-100 text-gray-600"}`}
                >
                  {member.is_active ? "Active" : "Inactive"}
                </span>
              </div>
              <div className="mt-4 space-y-1 text-sm text-[#68766D]">
                {member.phone && <p>{member.phone}</p>}
                <p>{branchesQuery.data?.find((branch) => branch.id === member.branch_id)?.name ?? "Branch unavailable"}</p>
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
