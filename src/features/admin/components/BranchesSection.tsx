
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Eye,
  X,
  Save,
  Loader2,
  MapPin,
  Power,
  Phone,
} from "lucide-react";

import { supabase } from "@/infrastructure/supabase/client";
import type { Tables } from "@/infrastructure/supabase/types";

type Branch = Tables<"branches">;
type StatusFilter = "all" | "active" | "inactive";
type ModalType = "add" | "edit" | "view" | null;

type BranchForm = {
  name: string;
  address: string;
  phone: string;
  phone_href: string;
  map_directions: string;
  is_active: boolean;
};

const EMPTY_FORM: BranchForm = {
  name: "",
  address: "",
  phone: "",
  phone_href: "",
  map_directions: "",
  is_active: true,
};

const inputClass =
  "mt-2 min-h-11 w-full rounded-xl border border-[#E4E9E3] bg-[#FAFBF9] px-3 text-sm outline-none focus:border-[#29483D]";

export function BranchesSection() {
  const queryClient = useQueryClient();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [modal, setModal] = useState<ModalType>(null);
  const [selected, setSelected] = useState<Branch | null>(null);
  const [form, setForm] = useState<BranchForm>(EMPTY_FORM);
  const [errorMessage, setErrorMessage] = useState("");

  const branchesQuery = useQuery({
    queryKey: ["admin-branches"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("branches")
        .select("*")
        .order("sort_order", { ascending: true });

      if (error) throw error;
      return data ?? [];
    },
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        name: form.name.trim(),
        address: form.address.trim(),
        phone: form.phone.trim(),
        phone_href: form.phone_href.trim(),
        map_directions: form.map_directions.trim(),
        is_active: form.is_active,
      };

      if (
        !payload.name ||
        !payload.address ||
        !payload.phone ||
        !payload.phone_href ||
        !payload.map_directions
      ) {
        throw new Error("Please fill in all required fields.");
      }

      if (modal === "edit" && selected) {
        const { error } = await supabase
          .from("branches")
          .update(payload)
          .eq("id", selected.id);

        if (error) throw error;
      } else {
        const id = `${form.name
          .toLowerCase()
          .trim()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "")}-${Date.now()}`;

        const { error } = await supabase.from("branches").insert({
          id,
          ...payload,
          sort_order: (branchesQuery.data?.length ?? 0) + 1,
        });

        if (error) throw error;
      }
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["admin-branches"],
      });
      await queryClient.invalidateQueries({
        queryKey: ["public-branches"],
      });
      setModal(null);
      setSelected(null);
      setForm(EMPTY_FORM);
      setErrorMessage("");
    },
    onError: (error) => {
      setErrorMessage(error.message);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("branches")
        .delete()
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["admin-branches"],
      });
      await queryClient.invalidateQueries({
        queryKey: ["public-branches"],
      });
    },
  });

  const toggleMutation = useMutation({
    mutationFn: async (branch: Branch) => {
      const { error } = await supabase
        .from("branches")
        .update({ is_active: !branch.is_active })
        .eq("id", branch.id);

      if (error) throw error;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["admin-branches"],
      });
      await queryClient.invalidateQueries({
        queryKey: ["public-branches"],
      });
    },
  });

  const branches = branchesQuery.data ?? [];
  const activeCount = branches.filter((branch) => branch.is_active).length;
  const inactiveCount = branches.filter((branch) => !branch.is_active).length;

  const filtered = branches.filter((branch) => {
    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "active" && branch.is_active) ||
      (statusFilter === "inactive" && !branch.is_active);

    const matchesSearch = [
      branch.name,
      branch.address,
      branch.phone,
      branch.id,
    ].some((value) =>
      String(value).toLowerCase().includes(search.toLowerCase()),
    );

    return matchesStatus && matchesSearch;
  });

  function updateField<K extends keyof BranchForm>(
    key: K,
    value: BranchForm[K],
  ) {
    setForm((old) => ({ ...old, [key]: value }));
  }

  function openAdd() {
    setSelected(null);
    setForm(EMPTY_FORM);
    setErrorMessage("");
    setModal("add");
  }

  function openEdit(branch: Branch) {
    setSelected(branch);
    setForm({
      name: branch.name,
      address: branch.address,
      phone: branch.phone,
      phone_href:
        branch.phone_href || `tel:${branch.phone.replace(/\s/g, "")}`,
      map_directions:
        branch.map_directions ||
        `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(branch.address)}`,
      is_active: branch.is_active,
    });
    setErrorMessage("");
    setModal("edit");
  }

  function openView(branch: Branch) {
    setSelected(branch);
    setModal("view");
  }

  function closeModal() {
    if (saveMutation.isPending) return;
    setModal(null);
    setSelected(null);
    setErrorMessage("");
  }

  const statCardClass = (filter: StatusFilter) =>
    `cursor-pointer rounded-2xl border p-5 text-left transition ${
      statusFilter === filter
        ? "border-[#29483D] bg-[#EAF0EB] shadow-sm"
        : "border-[#E9EDE8] bg-white hover:bg-[#F5F7F4]"
    }`;

  return (
    <div className="mx-auto max-w-[1400px]">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-[#9A8B70]">
            Administration
          </p>
          <h1 className="mt-1 text-3xl font-semibold text-[#29483D]">
            Branches Management
          </h1>
          <p className="mt-2 text-sm text-[#89938C]">
            Add, update and manage your salon branches.
          </p>
        </div>

        <button
          type="button"
          onClick={openAdd}
          className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#29483D] px-5 text-sm font-medium text-white transition hover:bg-[#203C32]"
        >
          <Plus className="size-4" />
          Add Branch
        </button>
      </div>

      <div className="mt-7 grid gap-4 sm:grid-cols-3">
        <button
          type="button"
          onClick={() => setStatusFilter("all")}
          className={statCardClass("all")}
        >
          <p className="text-sm text-[#89938C]">Total Branches</p>
          <p className="mt-2 text-3xl font-semibold text-[#29483D]">
            {branches.length}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter("active")}
          className={statCardClass("active")}
        >
          <p className="text-sm text-[#89938C]">Active Branches</p>
          <p className="mt-2 text-3xl font-semibold text-emerald-700">
            {activeCount}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter("inactive")}
          className={statCardClass("inactive")}
        >
          <p className="text-sm text-[#89938C]">Inactive Branches</p>
          <p className="mt-2 text-3xl font-semibold text-amber-700">
            {inactiveCount}
          </p>
        </button>
      </div>

      <div className="mt-6 flex items-center gap-3 rounded-xl border border-[#E4E9E3] bg-white px-4">
        <Search className="size-4 shrink-0 text-[#89938C]" />
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search branches by name, address or phone..."
          className="min-h-12 w-full bg-transparent text-sm outline-none"
        />
      </div>

      {branchesQuery.isLoading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="size-7 animate-spin text-[#29483D]" />
        </div>
      ) : branchesQuery.isError ? (
        <div className="mt-6 rounded-2xl border border-red-200 bg-white p-8 text-center text-sm text-red-600">
          Could not load branches: {branchesQuery.error.message}
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-[#E9EDE8] bg-white py-16 text-center">
          <MapPin className="mx-auto size-9 text-[#A5B0A8]" />
          <p className="mt-3 font-medium text-[#29483D]">
            No branches found
          </p>
          <p className="mt-1 text-sm text-[#89938C]">
            Add a branch or change your search or status filter.
          </p>
        </div>
      ) : (
        <div className="mt-6 overflow-hidden rounded-2xl border border-[#E9EDE8] bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-[#F5F7F4] text-xs uppercase tracking-wide text-[#89938C]">
                <tr>
                  <th className="px-5 py-4">Branch</th>
                  <th className="px-5 py-4">Address</th>
                  <th className="px-5 py-4">Phone</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF0EC]">
                {filtered.map((branch) => (
                  <tr key={branch.id} className="hover:bg-[#FAFBF9]">
                    <td className="px-5 py-4">
                      <p className="font-medium text-[#29483D]">
                        {branch.name}
                      </p>
                      <p className="mt-1 text-xs text-[#89938C]">
                        {branch.id}
                      </p>
                    </td>
                    <td className="max-w-[280px] px-5 py-4 text-[#68766D]">
                      {branch.address}
                    </td>
                    <td className="px-5 py-4 text-[#68766D]">
                      {branch.phone}
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium ${
                          branch.is_active
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {branch.is_active ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-1">
                        <button
                          type="button"
                          title="View branch"
                          onClick={() => openView(branch)}
                          className="rounded-lg p-2 text-[#68766D] hover:bg-[#EAF0EB] hover:text-[#29483D]"
                        >
                          <Eye className="size-4" />
                        </button>
                        <button
                          type="button"
                          title="Edit branch"
                          onClick={() => openEdit(branch)}
                          className="rounded-lg p-2 text-[#68766D] hover:bg-[#EAF0EB] hover:text-[#29483D]"
                        >
                          <Pencil className="size-4" />
                        </button>
                        <button
                          type="button"
                          title={branch.is_active ? "Deactivate" : "Activate"}
                          disabled={toggleMutation.isPending}
                          onClick={() => toggleMutation.mutate(branch)}
                          className="rounded-lg p-2 text-[#68766D] hover:bg-[#EAF0EB] hover:text-[#29483D] disabled:opacity-50"
                        >
                          <Power className="size-4" />
                        </button>
                        <button
                          type="button"
                          title="Delete branch"
                          disabled={deleteMutation.isPending}
                          onClick={() => {
                            if (
                              window.confirm(
                                `Delete "${branch.name}"? This cannot be undone.`,
                              )
                            ) {
                              deleteMutation.mutate(branch.id);
                            }
                          }}
                          className="rounded-lg p-2 text-red-500 hover:bg-red-50 disabled:opacity-50"
                        >
                          <Trash2 className="size-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {deleteMutation.isError && (
        <p className="mt-3 text-sm text-red-600">
          Delete failed: {deleteMutation.error.message}
        </p>
      )}

      {toggleMutation.isError && (
        <p className="mt-3 text-sm text-red-600">
          Status update failed: {toggleMutation.error.message}
        </p>
      )}

      {modal && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/50 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeModal();
          }}
        >
          <div className="my-auto w-full max-w-2xl rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-[#EEF0EC] px-5 py-4 md:px-7">
              <div>
                <h2 className="text-xl font-semibold text-[#29483D]">
                  {modal === "add"
                    ? "Add New Branch"
                    : modal === "edit"
                      ? "Edit Branch"
                      : "Branch Details"}
                </h2>
                <p className="mt-1 text-xs text-[#89938C]">
                  Lush Beauty Salon branch information
                </p>
              </div>
              <button
                type="button"
                onClick={closeModal}
                className="rounded-full p-2 hover:bg-[#F2F5F1]"
                aria-label="Close"
              >
                <X className="size-5" />
              </button>
            </div>

            {modal === "view" && selected ? (
              <div className="space-y-5 p-5 md:p-7">
                <div>
                  <p className="text-xs text-[#89938C]">Branch name</p>
                  <p className="mt-1 text-lg font-semibold text-[#29483D]">
                    {selected.name}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-[#89938C]">Address</p>
                  <p className="mt-1 text-sm leading-6 text-[#68766D]">
                    {selected.address}
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <p className="text-xs text-[#89938C]">Phone</p>
                    <p className="mt-1 text-sm text-[#29483D]">
                      {selected.phone}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#89938C]">Phone Link</p>
                    <p className="mt-1 break-all text-sm text-[#29483D]">
                      {selected.phone_href}
                    </p>
                  </div>
                </div>

                <div>
                  <p className="text-xs text-[#89938C]">Map Directions</p>
                  <a
                    href={
                      selected.map_directions ||
                      `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(selected.address)}`
                    }
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1 inline-block break-all text-sm text-[#29483D] underline"
                  >
                    Open branch directions
                  </a>
                </div>

                <div>
                  <p className="text-xs text-[#89938C]">Status</p>
                  <p className="mt-1 text-sm text-[#29483D]">
                    {selected.is_active ? "Active" : "Inactive"}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => openEdit(selected)}
                  className="inline-flex min-h-10 items-center gap-2 rounded-full bg-[#29483D] px-5 text-sm font-medium text-white"
                >
                  <Pencil className="size-4" />
                  Edit Branch
                </button>
              </div>
            ) : (
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  saveMutation.mutate();
                }}
                className="max-h-[75vh] space-y-4 overflow-y-auto p-5 md:p-7"
              >
                <label className="block text-sm font-medium text-[#526158]">
                  Branch Name *
                  <input
                    required
                    value={form.name}
                    onChange={(event) =>
                      updateField("name", event.target.value)
                    }
                    className={inputClass}
                    placeholder="e.g. Commercial Market Branch"
                  />
                </label>

                <label className="block text-sm font-medium text-[#526158]">
                  Address *
                  <textarea
                    required
                    rows={2}
                    value={form.address}
                    onChange={(event) =>
                      updateField("address", event.target.value)
                    }
                    className={inputClass}
                    placeholder="Enter complete branch address"
                  />
                </label>

                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block text-sm font-medium text-[#526158]">
                    Phone Number *
                    <input
                      required
                      value={form.phone}
                      onChange={(event) =>
                        updateField("phone", event.target.value)
                      }
                      className={inputClass}
                      placeholder="+92..."
                    />
                  </label>

                  <label className="block text-sm font-medium text-[#526158]">
                    Phone Link *
                    <input
                      required
                      value={form.phone_href}
                      onChange={(event) =>
                        updateField("phone_href", event.target.value)
                      }
                      className={inputClass}
                      placeholder="tel:+92..."
                    />
                  </label>
                </div>

                <label className="block text-sm font-medium text-[#526158]">
                  Map Directions URL *
                  <input
                    required
                    type="url"
                    value={form.map_directions}
                    onChange={(event) =>
                      updateField("map_directions", event.target.value)
                    }
                    className={inputClass}
                    placeholder="https://maps.google.com/..."
                  />
                </label>

                <label className="flex items-center gap-3 rounded-xl bg-[#F5F7F4] p-3 text-sm text-[#29483D]">
                  <input
                    type="checkbox"
                    checked={form.is_active}
                    onChange={(event) =>
                      updateField("is_active", event.target.checked)
                    }
                    className="size-4 accent-[#29483D]"
                  />
                  Show this branch as active
                </label>

                {errorMessage && (
                  <p className="rounded-xl bg-red-50 p-3 text-sm text-red-600">
                    {errorMessage}
                  </p>
                )}

                <div className="flex flex-wrap justify-end gap-2 border-t border-[#EEF0EC] pt-4">
                  <button
                    type="button"
                    onClick={closeModal}
                    disabled={saveMutation.isPending}
                    className="min-h-10 rounded-full border border-[#DDE4DD] px-5 text-sm font-medium text-[#526158]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saveMutation.isPending}
                    className="inline-flex min-h-10 items-center gap-2 rounded-full bg-[#29483D] px-5 text-sm font-medium text-white disabled:opacity-60"
                  >
                    {saveMutation.isPending ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <Save className="size-4" />
                    )}
                    {modal === "edit" ? "Save Changes" : "Add Branch"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
