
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
  Scissors,
  Power,
} from "lucide-react";

import { supabase } from "@/infrastructure/supabase/client";
import type { Tables } from "@/infrastructure/supabase/types";

type Service = Tables<"services">;

type ServiceForm = {
  category: string;
  category_note: string;
  name: string;
  price: string;
  amount: string;
  duration: string;
  image_key: string;
  summary: string;
  includes: string;
  is_active: boolean;
};

type StatusFilter = "all" | "active" | "inactive";

const EMPTY_FORM: ServiceForm = {
  category: "",
  category_note: "",
  name: "",
  price: "",
  amount: "",
  duration: "",
  image_key: "",
  summary: "",
  includes: "",
  is_active: true,
};

const inputClass =
  "mt-2 min-h-11 w-full rounded-xl border border-[#E4E9E3] bg-[#FAFBF9] px-3 text-sm outline-none focus:border-[#29483D]";

export function ServicesSection() {
  const queryClient = useQueryClient();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [modal, setModal] = useState<"add" | "edit" | "view" | null>(null);
  const [selected, setSelected] = useState<Service | null>(null);
  const [form, setForm] = useState<ServiceForm>(EMPTY_FORM);
  const [errorMessage, setErrorMessage] = useState("");

  const servicesQuery = useQuery({
    queryKey: ["admin-services"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("services")
        .select("*")
        .order("sort_order", { ascending: true });

      if (error) throw error;
      return data ?? [];
    },
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        category: form.category.trim(),
        category_note: form.category_note.trim() || null,
        name: form.name.trim(),
        price: form.price.trim(),
        amount: Number(form.amount),
        duration: form.duration.trim(),
        image_key: form.image_key.trim() || null,
        summary: form.summary.trim(),
        includes: form.includes
          .split("\n")
          .map((item) => item.trim())
          .filter(Boolean),
        is_active: form.is_active,
      };

      if (
        !payload.category ||
        !payload.name ||
        !payload.price ||
        !payload.duration ||
        !payload.image_key ||
        !payload.summary ||
        !Number.isFinite(payload.amount) ||
        payload.amount < 0
      ) {
        throw new Error("Please fill in all required fields correctly.");
      }

      if (modal === "edit" && selected) {
        const { error } = await supabase
          .from("services")
          .update(payload)
          .eq("id", selected.id);

        if (error) throw error;
      } else {
        const id = `${form.name
          .toLowerCase()
          .trim()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "")}-${Date.now()}`;

        const { error } = await supabase.from("services").insert({
          id,
          ...payload,
          sort_order: (servicesQuery.data?.length ?? 0) + 1,
        });

        if (error) throw error;
      }
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["admin-services"],
      });
      await queryClient.invalidateQueries({
        queryKey: ["public-services"],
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
        .from("services")
        .delete()
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["admin-services"],
      });
      await queryClient.invalidateQueries({
        queryKey: ["public-services"],
      });
    },
  });

  const toggleMutation = useMutation({
    mutationFn: async (service: Service) => {
      const { error } = await supabase
        .from("services")
        .update({ is_active: !service.is_active })
        .eq("id", service.id);

      if (error) throw error;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["admin-services"],
      });
      await queryClient.invalidateQueries({
        queryKey: ["public-services"],
      });
    },
  });

  const services = servicesQuery.data ?? [];

  const activeCount = services.filter((service) => service.is_active).length;
  const inactiveCount = services.filter((service) => !service.is_active).length;

  const filtered = services.filter((service) => {
    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "active" && service.is_active) ||
      (statusFilter === "inactive" && !service.is_active);

    const matchesSearch = [
      service.name,
      service.category,
      service.price,
      service.id,
    ].some((value) =>
      String(value).toLowerCase().includes(search.toLowerCase()),
    );

    return matchesStatus && matchesSearch;
  });

  function openAdd() {
    setSelected(null);
    setForm(EMPTY_FORM);
    setErrorMessage("");
    setModal("add");
  }

  function openEdit(service: Service) {
    setSelected(service);
    setForm({
      category: service.category,
      category_note: service.category_note ?? "",
      name: service.name,
      price: service.price,
      amount: String(service.amount),
      duration: service.duration,
      image_key: service.image_key ?? "",
      summary: service.summary,
      includes: service.includes.join("\n"),
      is_active: service.is_active,
    });
    setErrorMessage("");
    setModal("edit");
  }

  function openView(service: Service) {
    setSelected(service);
    setModal("view");
  }

  function closeModal() {
    if (saveMutation.isPending) return;
    setModal(null);
    setSelected(null);
    setErrorMessage("");
  }

  function updateField<K extends keyof ServiceForm>(
    key: K,
    value: ServiceForm[K],
  ) {
    setForm((old) => ({ ...old, [key]: value }));
  }

  const statCardClass = (filter: StatusFilter) =>
    `rounded-2xl border p-5 text-left transition cursor-pointer ${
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
            Services Management
          </h1>
          <p className="mt-2 text-sm text-[#89938C]">
            Add, update and manage your salon services.
          </p>
        </div>

        <button
          type="button"
          onClick={openAdd}
          className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#29483D] px-5 text-sm font-medium text-white transition hover:bg-[#203C32]"
        >
          <Plus className="size-4" />
          Add Service
        </button>
      </div>

      <div className="mt-7 grid gap-4 sm:grid-cols-3">
        <button
          type="button"
          onClick={() => setStatusFilter("all")}
          className={statCardClass("all")}
        >
          <p className="text-sm text-[#89938C]">Total Services</p>
          <p className="mt-2 text-3xl font-semibold text-[#29483D]">
            {services.length}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter("active")}
          className={statCardClass("active")}
        >
          <p className="text-sm text-[#89938C]">Active Services</p>
          <p className="mt-2 text-3xl font-semibold text-emerald-700">
            {activeCount}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter("inactive")}
          className={statCardClass("inactive")}
        >
          <p className="text-sm text-[#89938C]">Inactive Services</p>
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
          placeholder="Search services by name or category..."
          className="min-h-12 w-full bg-transparent text-sm outline-none"
        />
      </div>

      {servicesQuery.isLoading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="size-7 animate-spin text-[#29483D]" />
        </div>
      ) : servicesQuery.isError ? (
        <div className="mt-6 rounded-2xl border border-red-200 bg-white p-8 text-center text-sm text-red-600">
          Could not load services: {servicesQuery.error.message}
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-[#E9EDE8] bg-white py-16 text-center">
          <Scissors className="mx-auto size-9 text-[#A5B0A8]" />
          <p className="mt-3 font-medium text-[#29483D]">
            No services found
          </p>
          <p className="mt-1 text-sm text-[#89938C]">
            Add a new service or change your search or status filter.
          </p>
        </div>
      ) : (
        <div className="mt-6 overflow-hidden rounded-2xl border border-[#E9EDE8] bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-[#F5F7F4] text-xs uppercase tracking-wide text-[#89938C]">
                <tr>
                  <th className="px-5 py-4">Service</th>
                  <th className="px-5 py-4">Category</th>
                  <th className="px-5 py-4">Price</th>
                  <th className="px-5 py-4">Duration</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF0EC]">
                {filtered.map((service) => (
                  <tr key={service.id} className="hover:bg-[#FAFBF9]">
                    <td className="px-5 py-4">
                      <p className="font-medium text-[#29483D]">
                        {service.name}
                      </p>
                      <p className="mt-1 text-xs text-[#89938C]">
                        {service.id}
                      </p>
                    </td>
                    <td className="px-5 py-4 text-[#68766D]">
                      {service.category}
                    </td>
                    <td className="px-5 py-4 font-medium text-[#29483D]">
                      {service.price}
                    </td>
                    <td className="px-5 py-4 text-[#68766D]">
                      {service.duration}
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium ${
                          service.is_active
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {service.is_active ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-1">
                        <button
                          type="button"
                          title="View service"
                          onClick={() => openView(service)}
                          className="rounded-lg p-2 text-[#68766D] hover:bg-[#EAF0EB] hover:text-[#29483D]"
                        >
                          <Eye className="size-4" />
                        </button>
                        <button
                          type="button"
                          title="Edit service"
                          onClick={() => openEdit(service)}
                          className="rounded-lg p-2 text-[#68766D] hover:bg-[#EAF0EB] hover:text-[#29483D]"
                        >
                          <Pencil className="size-4" />
                        </button>
                        <button
                          type="button"
                          title={service.is_active ? "Deactivate" : "Activate"}
                          disabled={toggleMutation.isPending}
                          onClick={() => toggleMutation.mutate(service)}
                          className="rounded-lg p-2 text-[#68766D] hover:bg-[#EAF0EB] hover:text-[#29483D] disabled:opacity-50"
                        >
                          <Power className="size-4" />
                        </button>
                        <button
                          type="button"
                          title="Delete service"
                          disabled={deleteMutation.isPending}
                          onClick={() => {
                            if (
                              window.confirm(
                                `Delete "${service.name}"? This cannot be undone.`,
                              )
                            ) {
                              deleteMutation.mutate(service.id);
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
                    ? "Add New Service"
                    : modal === "edit"
                      ? "Edit Service"
                      : "Service Details"}
                </h2>
                <p className="mt-1 text-xs text-[#89938C]">
                  Lush Beauty Salon service information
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
                  <p className="text-xs text-[#89938C]">Service name</p>
                  <p className="mt-1 text-lg font-semibold text-[#29483D]">
                    {selected.name}
                  </p>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <p className="text-xs text-[#89938C]">Category</p>
                    <p className="mt-1 text-sm text-[#29483D]">
                      {selected.category}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#89938C]">Price</p>
                    <p className="mt-1 text-sm font-medium text-[#29483D]">
                      {selected.price}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#89938C]">Amount</p>
                    <p className="mt-1 text-sm text-[#29483D]">
                      Rs. {selected.amount.toLocaleString("en-PK")}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#89938C]">Duration</p>
                    <p className="mt-1 text-sm text-[#29483D]">
                      {selected.duration}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#89938C]">Image key</p>
                    <p className="mt-1 text-sm text-[#29483D]">
                      {selected.image_key || "Default service image"}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#89938C]">Status</p>
                    <p className="mt-1 text-sm text-[#29483D]">
                      {selected.is_active ? "Active" : "Inactive"}
                    </p>
                  </div>
                </div>
                <div>
                  <p className="text-xs text-[#89938C]">Description</p>
                  <p className="mt-1 text-sm leading-6 text-[#68766D]">
                    {selected.summary}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#89938C]">What's included</p>
                  <ul className="mt-2 list-inside list-disc space-y-1 text-sm text-[#68766D]">
                    {selected.includes.map((item, index) => (
                      <li key={`${index}-${item}`}>{item}</li>
                    ))}
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={() => openEdit(selected)}
                  className="inline-flex min-h-10 items-center gap-2 rounded-full bg-[#29483D] px-5 text-sm font-medium text-white"
                >
                  <Pencil className="size-4" />
                  Edit Service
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
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block text-sm font-medium text-[#526158]">
                    Service Name *
                    <input
                      required
                      value={form.name}
                      onChange={(event) =>
                        updateField("name", event.target.value)
                      }
                      className={inputClass}
                      placeholder="e.g. Bridal Makeup"
                    />
                  </label>

                  <label className="block text-sm font-medium text-[#526158]">
                    Category Note
                    <input
                      value={form.category_note}
                      onChange={(event) =>
                        updateField("category_note", event.target.value)
                      }
                      className={inputClass}
                      placeholder="Optional note shown under the category"
                    />
                  </label>

                  <label className="block text-sm font-medium text-[#526158]">
                    Category *
                    <input
                      required
                      value={form.category}
                      onChange={(event) =>
                        updateField("category", event.target.value)
                      }
                      className={inputClass}
                      placeholder="e.g. Bridal Services"
                    />
                  </label>

                  <label className="block text-sm font-medium text-[#526158]">
                    Display Price *
                    <input
                      required
                      value={form.price}
                      onChange={(event) =>
                        updateField("price", event.target.value)
                      }
                      className={inputClass}
                      placeholder="e.g. Rs. 15,000"
                    />
                  </label>

                  <label className="block text-sm font-medium text-[#526158]">
                    Numeric Amount (PKR) *
                    <input
                      required
                      type="number"
                      min="0"
                      value={form.amount}
                      onChange={(event) =>
                        updateField("amount", event.target.value)
                      }
                      className={inputClass}
                      placeholder="15000"
                    />
                  </label>

                  <label className="block text-sm font-medium text-[#526158]">
                    Duration *
                    <input
                      required
                      value={form.duration}
                      onChange={(event) =>
                        updateField("duration", event.target.value)
                      }
                      className={inputClass}
                      placeholder="e.g. 2–3 hours"
                    />
                  </label>

                  <label className="block text-sm font-medium text-[#526158]">
                    Image Key *
                    <input
                      required
                      value={form.image_key}
                      onChange={(event) =>
                        updateField("image_key", event.target.value)
                      }
                      className={inputClass}
                      placeholder="e.g. heroBride"
                    />
                  </label>
                </div>

                <label className="block text-sm font-medium text-[#526158]">
                  Description *
                  <textarea
                    required
                    rows={3}
                    value={form.summary}
                    onChange={(event) =>
                      updateField("summary", event.target.value)
                    }
                    className={inputClass}
                    placeholder="Describe this salon service..."
                  />
                </label>

                <label className="block text-sm font-medium text-[#526158]">
                  What's Included
                  <textarea
                    rows={4}
                    value={form.includes}
                    onChange={(event) =>
                      updateField("includes", event.target.value)
                    }
                    className={inputClass}
                    placeholder={"Skin preparation\nHD makeup\nHairstyling"}
                  />
                  <span className="mt-1 block text-xs font-normal text-[#89938C]">
                    Write one item per line.
                  </span>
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
                  Show this service as active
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
                    {modal === "edit" ? "Save Changes" : "Add Service"}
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
