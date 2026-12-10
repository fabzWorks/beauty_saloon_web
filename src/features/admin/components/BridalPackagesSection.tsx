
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
  Crown,
  CalendarDays,
  Power,
  Gift,
  MapPin,
} from "lucide-react";

import { supabase } from "@/infrastructure/supabase/client";
import type { Tables } from "@/infrastructure/supabase/types";

type BridalPackage = Tables<"bridal_packages">;
type SalonEvent = Tables<"salon_events">;
type Branch = Tables<"branches">;

type Tab = "packages" | "events";
type StatusFilter = "all" | "active" | "inactive";
type ModalType = "add" | "edit" | "view" | null;

type PackageForm = {
  title: string;
  category: string;
  description: string;
  image_url: string;
  price: string;
  discounted_price: string;
  included_services: string;
  duration: string;
  offer_start_date: string;
  offer_expiry_date: string;
  is_active: boolean;
  is_featured: boolean;
};

type EventForm = {
  title: string;
  description: string;
  image_url: string;
  starts_at: string;
  ends_at: string;
  location: string;
  is_free: boolean;
  ticket_price: string;
  registration_deadline: string;
  registration_url: string;
  whatsapp_phone: string;
  branch_ids: string[];
  is_active: boolean;
};

const EMPTY_PACKAGE: PackageForm = {
  title: "",
  category: "mehndi",
  description: "",
  image_url: "",
  price: "",
  discounted_price: "",
  included_services: "",
  duration: "",
  offer_start_date: "",
  offer_expiry_date: "",
  is_active: true,
  is_featured: false,
};

const EMPTY_EVENT: EventForm = {
  title: "",
  description: "",
  image_url: "",
  starts_at: "",
  ends_at: "",
  location: "",
  is_free: true,
  ticket_price: "",
  registration_deadline: "",
  registration_url: "",
  whatsapp_phone: "",
  branch_ids: [],
  is_active: true,
};

const inputClass =
  "mt-2 min-h-11 w-full rounded-xl border border-[#E4E9E3] bg-[#FAFBF9] px-3 text-sm outline-none focus:border-[#29483D]";

const categories = [
  { value: "mehndi", label: "Mehndi" },
  { value: "baraat", label: "Baraat" },
  { value: "walima", label: "Walima" },
  { value: "complete", label: "Complete Bridal" },
  { value: "custom", label: "Custom" },
];

function toLocalDateTime(value: string | null) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
}

function toIso(value: string) {
  return value ? new Date(value).toISOString() : null;
}

function formatDate(value: string | null) {
  if (!value) return "Not set";
  return new Date(value).toLocaleString("en-PK", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function formatPrice(value: number | null) {
  if (value === null) return "Not set";
  return `Rs. ${value.toLocaleString("en-PK")}`;
}

export function BridalPackagesSection() {
  const queryClient = useQueryClient();

  const [tab, setTab] = useState<Tab>("packages");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [modal, setModal] = useState<ModalType>(null);
  const [selectedPackage, setSelectedPackage] =
    useState<BridalPackage | null>(null);
  const [selectedEvent, setSelectedEvent] =
    useState<SalonEvent | null>(null);
  const [packageForm, setPackageForm] =
    useState<PackageForm>(EMPTY_PACKAGE);
  const [eventForm, setEventForm] = useState<EventForm>(EMPTY_EVENT);
  const [errorMessage, setErrorMessage] = useState("");

  const dataQuery = useQuery({
    queryKey: ["admin-bridal-events"],
    queryFn: async () => {
      const [packagesResult, eventsResult, branchesResult, assignmentsResult] =
        await Promise.all([
          supabase
            .from("bridal_packages")
            .select("*")
            .order("sort_order", { ascending: true }),
          supabase
            .from("salon_events")
            .select("*")
            .order("starts_at", { ascending: true }),
          supabase
            .from("branches")
            .select("*")
            .order("sort_order", { ascending: true }),
          supabase.from("event_branches").select("*"),
        ]);

      if (packagesResult.error) throw packagesResult.error;
      if (eventsResult.error) throw eventsResult.error;
      if (branchesResult.error) throw branchesResult.error;
      if (assignmentsResult.error) throw assignmentsResult.error;

      return {
        packages: packagesResult.data ?? [],
        events: eventsResult.data ?? [],
        branches: branchesResult.data ?? [],
        assignments: assignmentsResult.data ?? [],
      };
    },
  });

  const packages = dataQuery.data?.packages ?? [];
  const events = dataQuery.data?.events ?? [];
  const branches = (dataQuery.data?.branches ?? []).filter(
    (branch) => branch.is_active,
  );
  const assignments = dataQuery.data?.assignments ?? [];

  const currentItems = tab === "packages" ? packages : events;

  const activeCount = currentItems.filter((item) => item.is_active).length;
  const inactiveCount = currentItems.length - activeCount;

  const filteredPackages = packages.filter((item) => {
    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "active" && item.is_active) ||
      (statusFilter === "inactive" && !item.is_active);

    const matchesSearch = [
      item.title,
      item.category,
      item.description,
    ].some((value) =>
      value.toLowerCase().includes(search.toLowerCase()),
    );

    return matchesStatus && matchesSearch;
  });

  const filteredEvents = events.filter((item) => {
    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "active" && item.is_active) ||
      (statusFilter === "inactive" && !item.is_active);

    const matchesSearch = [
      item.title,
      item.description,
      item.location,
    ].some((value) =>
      value.toLowerCase().includes(search.toLowerCase()),
    );

    return matchesStatus && matchesSearch;
  });

  function invalidateData() {
    return Promise.all([
      queryClient.invalidateQueries({
        queryKey: ["admin-bridal-events"],
      }),
      queryClient.invalidateQueries({
        queryKey: ["public-bridal-packages"],
      }),
      queryClient.invalidateQueries({
        queryKey: ["public-salon-events"],
      }),
    ]);
  }

  const savePackageMutation = useMutation({
    mutationFn: async () => {
      const price = Number(packageForm.price);
      const discountedPrice =
        packageForm.discounted_price.trim() === ""
          ? null
          : Number(packageForm.discounted_price);

      if (
        !packageForm.title.trim() ||
        !packageForm.description.trim() ||
        !Number.isFinite(price) ||
        price < 0
      ) {
        throw new Error("Please fill in all required package fields.");
      }

      if (
        discountedPrice !== null &&
        (!Number.isFinite(discountedPrice) ||
          discountedPrice < 0 ||
          discountedPrice >= price)
      ) {
        throw new Error(
          "Discounted price must be lower than the regular price.",
        );
      }

      if (
        packageForm.offer_start_date &&
        packageForm.offer_expiry_date &&
        packageForm.offer_expiry_date < packageForm.offer_start_date
      ) {
        throw new Error("Offer expiry date cannot be before its start date.");
      }

      const payload = {
        title: packageForm.title.trim(),
        category: packageForm.category,
        description: packageForm.description.trim(),
        image_url: packageForm.image_url.trim(),
        price,
        discounted_price: discountedPrice,
        included_services: packageForm.included_services
          .split("\n")
          .map((item) => item.trim())
          .filter(Boolean),
        duration: packageForm.duration.trim(),
        offer_start_date: packageForm.offer_start_date || null,
        offer_expiry_date: packageForm.offer_expiry_date || null,
        is_active: packageForm.is_active,
        is_featured: packageForm.is_featured,
      };

      if (modal === "edit" && selectedPackage) {
        const { error } = await supabase
          .from("bridal_packages")
          .update(payload)
          .eq("id", selectedPackage.id);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("bridal_packages")
          .insert({
            ...payload,
            sort_order: packages.length + 1,
          });

        if (error) throw error;
      }
    },
    onSuccess: async () => {
      await invalidateData();
      setModal(null);
      setSelectedPackage(null);
      setPackageForm(EMPTY_PACKAGE);
      setErrorMessage("");
    },
    onError: (error) => setErrorMessage(error.message),
  });

  const saveEventMutation = useMutation({
    mutationFn: async () => {
      if (
        !eventForm.title.trim() ||
        !eventForm.description.trim() ||
        !eventForm.starts_at ||
        !eventForm.location.trim()
      ) {
        throw new Error("Please fill in all required event fields.");
      }

      if (
        !eventForm.is_free &&
        (!eventForm.ticket_price ||
          !Number.isFinite(Number(eventForm.ticket_price)) ||
          Number(eventForm.ticket_price) < 0)
      ) {
        throw new Error("Please enter a valid ticket price.");
      }

      if (
        eventForm.ends_at &&
        new Date(eventForm.ends_at) < new Date(eventForm.starts_at)
      ) {
        throw new Error("Event end date cannot be before its start date.");
      }

      const payload = {
        title: eventForm.title.trim(),
        description: eventForm.description.trim(),
        image_url: eventForm.image_url.trim(),
        starts_at: toIso(eventForm.starts_at)!,
        ends_at: toIso(eventForm.ends_at),
        location: eventForm.location.trim(),
        is_free: eventForm.is_free,
        ticket_price: eventForm.is_free
          ? null
          : Number(eventForm.ticket_price),
        registration_deadline: toIso(eventForm.registration_deadline),
        registration_url: eventForm.registration_url.trim(),
        whatsapp_phone: eventForm.whatsapp_phone.trim(),
        is_active: eventForm.is_active,
      };

      let eventId = selectedEvent?.id;

      if (modal === "edit" && eventId) {
        const { error } = await supabase
          .from("salon_events")
          .update(payload)
          .eq("id", eventId);

        if (error) throw error;
      } else {
        const { data, error } = await supabase
          .from("salon_events")
          .insert(payload)
          .select("id")
          .single();

        if (error) throw error;
        eventId = data.id;
      }

      if (!eventId) throw new Error("Could not identify the saved event.");

      const { error: deleteError } = await supabase
        .from("event_branches")
        .delete()
        .eq("event_id", eventId);

      if (deleteError) throw deleteError;

      if (eventForm.branch_ids.length > 0) {
        const { error: assignmentError } = await supabase
          .from("event_branches")
          .insert(
            eventForm.branch_ids.map((branchId) => ({
              event_id: eventId!,
              branch_id: branchId,
            })),
          );

        if (assignmentError) throw assignmentError;
      }
    },
    onSuccess: async () => {
      await invalidateData();
      setModal(null);
      setSelectedEvent(null);
      setEventForm(EMPTY_EVENT);
      setErrorMessage("");
    },
    onError: (error) => setErrorMessage(error.message),
  });

  const deletePackageMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("bridal_packages")
        .delete()
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: invalidateData,
  });

  const deleteEventMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error: assignmentError } = await supabase
        .from("event_branches")
        .delete()
        .eq("event_id", id);

      if (assignmentError) throw assignmentError;

      const { error } = await supabase
        .from("salon_events")
        .delete()
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: invalidateData,
  });

  const togglePackageMutation = useMutation({
    mutationFn: async (item: BridalPackage) => {
      const { error } = await supabase
        .from("bridal_packages")
        .update({ is_active: !item.is_active })
        .eq("id", item.id);

      if (error) throw error;
    },
    onSuccess: invalidateData,
  });

  const toggleEventMutation = useMutation({
    mutationFn: async (item: SalonEvent) => {
      const { error } = await supabase
        .from("salon_events")
        .update({ is_active: !item.is_active })
        .eq("id", item.id);

      if (error) throw error;
    },
    onSuccess: invalidateData,
  });

  function openAdd() {
    setErrorMessage("");
    setSelectedPackage(null);
    setSelectedEvent(null);

    if (tab === "packages") {
      setPackageForm(EMPTY_PACKAGE);
    } else {
      setEventForm(EMPTY_EVENT);
    }

    setModal("add");
  }

  function openPackageEdit(item: BridalPackage) {
    setSelectedPackage(item);
    setPackageForm({
      title: item.title,
      category: item.category,
      description: item.description,
      image_url: item.image_url,
      price: String(item.price),
      discounted_price:
        item.discounted_price === null
          ? ""
          : String(item.discounted_price),
      included_services: item.included_services.join("\n"),
      duration: item.duration,
      offer_start_date: item.offer_start_date ?? "",
      offer_expiry_date: item.offer_expiry_date ?? "",
      is_active: item.is_active,
      is_featured: item.is_featured,
    });
    setErrorMessage("");
    setModal("edit");
  }

  function openEventEdit(item: SalonEvent) {
    setSelectedEvent(item);

    setEventForm({
      title: item.title,
      description: item.description,
      image_url: item.image_url,
      starts_at: toLocalDateTime(item.starts_at),
      ends_at: toLocalDateTime(item.ends_at),
      location: item.location,
      is_free: item.is_free,
      ticket_price:
        item.ticket_price === null ? "" : String(item.ticket_price),
      registration_deadline: toLocalDateTime(item.registration_deadline),
      registration_url: item.registration_url,
      whatsapp_phone: item.whatsapp_phone,
      branch_ids: assignments
        .filter((assignment) => assignment.event_id === item.id)
        .map((assignment) => assignment.branch_id),
      is_active: item.is_active,
    });

    setErrorMessage("");
    setModal("edit");
  }

  function closeModal() {
    if (savePackageMutation.isPending || saveEventMutation.isPending) return;
    setModal(null);
    setSelectedPackage(null);
    setSelectedEvent(null);
    setErrorMessage("");
  }

  function updatePackage<K extends keyof PackageForm>(
    key: K,
    value: PackageForm[K],
  ) {
    setPackageForm((old) => ({ ...old, [key]: value }));
  }

  function updateEvent<K extends keyof EventForm>(
    key: K,
    value: EventForm[K],
  ) {
    setEventForm((old) => ({ ...old, [key]: value }));
  }

  function toggleBranch(id: string) {
    setEventForm((old) => ({
      ...old,
      branch_ids: old.branch_ids.includes(id)
        ? old.branch_ids.filter((branchId) => branchId !== id)
        : [...old.branch_ids, id],
    }));
  }

  const statCardClass = (filter: StatusFilter) =>
    `rounded-2xl border p-5 text-left transition ${
      statusFilter === filter
        ? "border-[#29483D] bg-[#EAF0EB] shadow-sm"
        : "border-[#E9EDE8] bg-white hover:bg-[#F5F7F4]"
    }`;

  const isSaving =
    savePackageMutation.isPending || saveEventMutation.isPending;

  return (
    <div className="mx-auto max-w-[1400px]">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-[#9A8B70]">
            Administration
          </p>
          <h1 className="mt-1 text-3xl font-semibold text-[#29483D]">
            Bridal & Events
          </h1>
          <p className="mt-2 text-sm text-[#89938C]">
            Manage bridal packages, special offers and salon events.
          </p>
        </div>

        <button
          type="button"
          onClick={openAdd}
          className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#29483D] px-5 text-sm font-medium text-white transition hover:bg-[#203C32]"
        >
          <Plus className="size-4" />
          Add {tab === "packages" ? "Package" : "Event"}
        </button>
      </div>

      <div className="mt-7 flex flex-wrap gap-2 rounded-2xl border border-[#E9EDE8] bg-white p-2">
        <button
          type="button"
          onClick={() => {
            setTab("packages");
            setStatusFilter("all");
            setSearch("");
            setModal(null);
          }}
          className={`inline-flex min-h-10 items-center gap-2 rounded-xl px-5 text-sm font-medium transition ${
            tab === "packages"
              ? "bg-[#29483D] text-white"
              : "text-[#68766D] hover:bg-[#F5F7F4]"
          }`}
        >
          <Crown className="size-4" />
          Bridal Packages
        </button>

        <button
          type="button"
          onClick={() => {
            setTab("events");
            setStatusFilter("all");
            setSearch("");
            setModal(null);
          }}
          className={`inline-flex min-h-10 items-center gap-2 rounded-xl px-5 text-sm font-medium transition ${
            tab === "events"
              ? "bg-[#29483D] text-white"
              : "text-[#68766D] hover:bg-[#F5F7F4]"
          }`}
        >
          <CalendarDays className="size-4" />
          Salon Events
        </button>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <button
          type="button"
          onClick={() => setStatusFilter("all")}
          className={statCardClass("all")}
        >
          <p className="text-sm text-[#89938C]">
            Total {tab === "packages" ? "Packages" : "Events"}
          </p>
          <p className="mt-2 text-3xl font-semibold text-[#29483D]">
            {currentItems.length}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter("active")}
          className={statCardClass("active")}
        >
          <p className="text-sm text-[#89938C]">Active</p>
          <p className="mt-2 text-3xl font-semibold text-emerald-700">
            {activeCount}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter("inactive")}
          className={statCardClass("inactive")}
        >
          <p className="text-sm text-[#89938C]">Inactive</p>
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
          placeholder={
            tab === "packages"
              ? "Search packages..."
              : "Search events..."
          }
          className="min-h-12 w-full bg-transparent text-sm outline-none"
        />
      </div>

      {dataQuery.isLoading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="size-7 animate-spin text-[#29483D]" />
        </div>
      ) : dataQuery.isError ? (
        <div className="mt-6 rounded-2xl border border-red-200 bg-white p-8 text-center text-sm text-red-600">
          Could not load data: {dataQuery.error.message}
        </div>
      ) : tab === "packages" ? (
        filteredPackages.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-[#E9EDE8] bg-white py-16 text-center">
            <Crown className="mx-auto size-9 text-[#A5B0A8]" />
            <p className="mt-3 font-medium text-[#29483D]">
              No bridal packages found
            </p>
            <p className="mt-1 text-sm text-[#89938C]">
              Add a package or change your search or status filter.
            </p>
          </div>
        ) : (
          <div className="mt-6 overflow-hidden rounded-2xl border border-[#E9EDE8] bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left text-sm">
                <thead className="bg-[#F5F7F4] text-xs uppercase tracking-wide text-[#89938C]">
                  <tr>
                    <th className="px-5 py-4">Package</th>
                    <th className="px-5 py-4">Category</th>
                    <th className="px-5 py-4">Price</th>
                    <th className="px-5 py-4">Offer Expiry</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF0EC]">
                  {filteredPackages.map((item) => (
                    <tr key={item.id} className="hover:bg-[#FAFBF9]">
                      <td className="px-5 py-4">
                        <p className="font-medium text-[#29483D]">
                          {item.title}
                        </p>
                        <p className="mt-1 text-xs text-[#89938C]">
                          {item.is_featured ? "Featured package" : item.duration}
                        </p>
                      </td>
                      <td className="px-5 py-4 capitalize text-[#68766D]">
                        {item.category}
                      </td>
                      <td className="px-5 py-4">
                        {item.discounted_price !== null ? (
                          <>
                            <p className="font-semibold text-emerald-700">
                              {formatPrice(item.discounted_price)}
                            </p>
                            <p className="text-xs text-[#89938C] line-through">
                              {formatPrice(item.price)}
                            </p>
                          </>
                        ) : (
                          <p className="font-medium text-[#29483D]">
                            {formatPrice(item.price)}
                          </p>
                        )}
                      </td>
                      <td className="px-5 py-4 text-[#68766D]">
                        {item.offer_expiry_date || "No expiry"}
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-medium ${
                            item.is_active
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-amber-50 text-amber-700"
                          }`}
                        >
                          {item.is_active ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-1">
                          <button
                            type="button"
                            title="View package"
                            onClick={() => {
                              setSelectedPackage(item);
                              setModal("view");
                            }}
                            className="rounded-lg p-2 text-[#68766D] hover:bg-[#EAF0EB]"
                          >
                            <Eye className="size-4" />
                          </button>
                          <button
                            type="button"
                            title="Edit package"
                            onClick={() => openPackageEdit(item)}
                            className="rounded-lg p-2 text-[#68766D] hover:bg-[#EAF0EB]"
                          >
                            <Pencil className="size-4" />
                          </button>
                          <button
                            type="button"
                            title="Change status"
                            disabled={togglePackageMutation.isPending}
                            onClick={() => togglePackageMutation.mutate(item)}
                            className="rounded-lg p-2 text-[#68766D] hover:bg-[#EAF0EB] disabled:opacity-50"
                          >
                            <Power className="size-4" />
                          </button>
                          <button
                            type="button"
                            title="Delete package"
                            disabled={deletePackageMutation.isPending}
                            onClick={() => {
                              if (window.confirm(`Delete "${item.title}"?`)) {
                                deletePackageMutation.mutate(item.id);
                              }
                            }}
                            className="rounded-lg p-2 text-red-500 hover:bg-red-50"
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
        )
      ) : filteredEvents.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-[#E9EDE8] bg-white py-16 text-center">
          <CalendarDays className="mx-auto size-9 text-[#A5B0A8]" />
          <p className="mt-3 font-medium text-[#29483D]">
            No events found
          </p>
          <p className="mt-1 text-sm text-[#89938C]">
            Add an event or change your search or status filter.
          </p>
        </div>
      ) : (
        <div className="mt-6 overflow-hidden rounded-2xl border border-[#E9EDE8] bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-[#F5F7F4] text-xs uppercase tracking-wide text-[#89938C]">
                <tr>
                  <th className="px-5 py-4">Event</th>
                  <th className="px-5 py-4">Date</th>
                  <th className="px-5 py-4">Branches</th>
                  <th className="px-5 py-4">Entry</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF0EC]">
                {filteredEvents.map((item) => {
                  const eventBranchIds = assignments
                    .filter((assignment) => assignment.event_id === item.id)
                    .map((assignment) => assignment.branch_id);

                  return (
                    <tr key={item.id} className="hover:bg-[#FAFBF9]">
                      <td className="px-5 py-4">
                        <p className="font-medium text-[#29483D]">
                          {item.title}
                        </p>
                        <p className="mt-1 text-xs text-[#89938C]">
                          {item.location}
                        </p>
                      </td>
                      <td className="px-5 py-4 text-[#68766D]">
                        {formatDate(item.starts_at)}
                      </td>
                      <td className="px-5 py-4 text-[#68766D]">
                        {eventBranchIds.length === 0
                          ? "No branches"
                          : eventBranchIds.length === branches.length
                            ? "All active branches"
                            : `${eventBranchIds.length} branch(es)`}
                      </td>
                      <td className="px-5 py-4 text-[#68766D]">
                        {item.is_free
                          ? "Free"
                          : formatPrice(item.ticket_price)}
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-medium ${
                            item.is_active
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-amber-50 text-amber-700"
                          }`}
                        >
                          {item.is_active ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-1">
                          <button
                            type="button"
                            title="View event"
                            onClick={() => {
                              setSelectedEvent(item);
                              setModal("view");
                            }}
                            className="rounded-lg p-2 text-[#68766D] hover:bg-[#EAF0EB]"
                          >
                            <Eye className="size-4" />
                          </button>
                          <button
                            type="button"
                            title="Edit event"
                            onClick={() => openEventEdit(item)}
                            className="rounded-lg p-2 text-[#68766D] hover:bg-[#EAF0EB]"
                          >
                            <Pencil className="size-4" />
                          </button>
                          <button
                            type="button"
                            title="Change status"
                            disabled={toggleEventMutation.isPending}
                            onClick={() => toggleEventMutation.mutate(item)}
                            className="rounded-lg p-2 text-[#68766D] hover:bg-[#EAF0EB]"
                          >
                            <Power className="size-4" />
                          </button>
                          <button
                            type="button"
                            title="Delete event"
                            disabled={deleteEventMutation.isPending}
                            onClick={() => {
                              if (window.confirm(`Delete "${item.title}"?`)) {
                                deleteEventMutation.mutate(item.id);
                              }
                            }}
                            className="rounded-lg p-2 text-red-500 hover:bg-red-50"
                          >
                            <Trash2 className="size-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {(
        deletePackageMutation.isError ||
        deleteEventMutation.isError ||
        togglePackageMutation.isError ||
        toggleEventMutation.isError
      ) && (
        <p className="mt-3 text-sm text-red-600">
          Action failed:{" "}
          {deletePackageMutation.error?.message ||
            deleteEventMutation.error?.message ||
            togglePackageMutation.error?.message ||
            toggleEventMutation.error?.message}
        </p>
      )}

      {modal && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/50 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeModal();
          }}
        >
          <div className="my-auto w-full max-w-3xl rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-[#EEF0EC] px-5 py-4 md:px-7">
              <div>
                <h2 className="text-xl font-semibold text-[#29483D]">
                  {modal === "view"
                    ? tab === "packages"
                      ? "Package Details"
                      : "Event Details"
                    : modal === "edit"
                      ? tab === "packages"
                        ? "Edit Bridal Package"
                        : "Edit Event"
                      : tab === "packages"
                        ? "Add Bridal Package"
                        : "Add Salon Event"}
                </h2>
                <p className="mt-1 text-xs text-[#89938C]">
                  Lush Beauty Salon management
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

            {modal === "view" && tab === "packages" && selectedPackage ? (
              <div className="space-y-5 p-5 md:p-7">
                <div>
                  <p className="text-xs text-[#89938C]">Package name</p>
                  <p className="mt-1 text-lg font-semibold text-[#29483D]">
                    {selectedPackage.title}
                  </p>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <p className="text-xs text-[#89938C]">Category</p>
                    <p className="mt-1 capitalize text-sm text-[#29483D]">
                      {selectedPackage.category}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#89938C]">Duration</p>
                    <p className="mt-1 text-sm text-[#29483D]">
                      {selectedPackage.duration || "Not set"}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#89938C]">Regular price</p>
                    <p className="mt-1 text-sm text-[#29483D]">
                      {formatPrice(selectedPackage.price)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#89938C]">Discounted price</p>
                    <p className="mt-1 text-sm text-emerald-700">
                      {formatPrice(selectedPackage.discounted_price)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#89938C]">Offer starts</p>
                    <p className="mt-1 text-sm text-[#29483D]">
                      {selectedPackage.offer_start_date || "Not set"}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#89938C]">Offer expires</p>
                    <p className="mt-1 text-sm text-[#29483D]">
                      {selectedPackage.offer_expiry_date || "Not set"}
                    </p>
                  </div>
                </div>
                <div>
                  <p className="text-xs text-[#89938C]">Description</p>
                  <p className="mt-1 text-sm leading-6 text-[#68766D]">
                    {selectedPackage.description}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#89938C]">Included services</p>
                  <ul className="mt-2 list-inside list-disc space-y-1 text-sm text-[#68766D]">
                    {selectedPackage.included_services.map((item, index) => (
                      <li key={`${index}-${item}`}>{item}</li>
                    ))}
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={() => openPackageEdit(selectedPackage)}
                  className="inline-flex min-h-10 items-center gap-2 rounded-full bg-[#29483D] px-5 text-sm font-medium text-white"
                >
                  <Pencil className="size-4" />
                  Edit Package
                </button>
              </div>
            ) : modal === "view" && tab === "events" && selectedEvent ? (
              <div className="space-y-5 p-5 md:p-7">
                <div>
                  <p className="text-xs text-[#89938C]">Event name</p>
                  <p className="mt-1 text-lg font-semibold text-[#29483D]">
                    {selectedEvent.title}
                  </p>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <p className="text-xs text-[#89938C]">Start</p>
                    <p className="mt-1 text-sm text-[#29483D]">
                      {formatDate(selectedEvent.starts_at)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#89938C]">End</p>
                    <p className="mt-1 text-sm text-[#29483D]">
                      {formatDate(selectedEvent.ends_at)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#89938C]">Location</p>
                    <p className="mt-1 text-sm text-[#29483D]">
                      {selectedEvent.location}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#89938C]">Entry</p>
                    <p className="mt-1 text-sm text-[#29483D]">
                      {selectedEvent.is_free
                        ? "Free"
                        : formatPrice(selectedEvent.ticket_price)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#89938C]">Registration deadline</p>
                    <p className="mt-1 text-sm text-[#29483D]">
                      {formatDate(selectedEvent.registration_deadline)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#89938C]">WhatsApp</p>
                    <p className="mt-1 text-sm text-[#29483D]">
                      {selectedEvent.whatsapp_phone || "Not set"}
                    </p>
                  </div>
                </div>
                <div>
                  <p className="text-xs text-[#89938C]">Description</p>
                  <p className="mt-1 text-sm leading-6 text-[#68766D]">
                    {selectedEvent.description}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#89938C]">Assigned branches</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {assignments
                      .filter((item) => item.event_id === selectedEvent.id)
                      .map((assignment) => {
                        const branch = dataQuery.data?.branches.find(
                          (item) => item.id === assignment.branch_id,
                        );
                        return (
                          <span
                            key={assignment.id}
                            className="rounded-full bg-[#EAF0EB] px-3 py-1 text-xs text-[#29483D]"
                          >
                            {branch?.name ?? assignment.branch_id}
                          </span>
                        );
                      })}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => openEventEdit(selectedEvent)}
                  className="inline-flex min-h-10 items-center gap-2 rounded-full bg-[#29483D] px-5 text-sm font-medium text-white"
                >
                  <Pencil className="size-4" />
                  Edit Event
                </button>
              </div>
            ) : (
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  if (tab === "packages") {
                    savePackageMutation.mutate();
                  } else {
                    saveEventMutation.mutate();
                  }
                }}
                className="max-h-[75vh] space-y-4 overflow-y-auto p-5 md:p-7"
              >
                {tab === "packages" ? (
                  <>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <label className="block text-sm font-medium text-[#526158]">
                        Package Name *
                        <input
                          required
                          value={packageForm.title}
                          onChange={(event) =>
                            updatePackage("title", event.target.value)
                          }
                          className={inputClass}
                          placeholder="e.g. Royal Bridal Package"
                        />
                      </label>

                      <label className="block text-sm font-medium text-[#526158]">
                        Category *
                        <select
                          value={packageForm.category}
                          onChange={(event) =>
                            updatePackage("category", event.target.value)
                          }
                          className={inputClass}
                        >
                          {categories.map((category) => (
                            <option
                              key={category.value}
                              value={category.value}
                            >
                              {category.label}
                            </option>
                          ))}
                        </select>
                      </label>

                      <label className="block text-sm font-medium text-[#526158]">
                        Regular Price (PKR) *
                        <input
                          required
                          type="number"
                          min="0"
                          value={packageForm.price}
                          onChange={(event) =>
                            updatePackage("price", event.target.value)
                          }
                          className={inputClass}
                          placeholder="50000"
                        />
                      </label>

                      <label className="block text-sm font-medium text-[#526158]">
                        Discounted Price (PKR)
                        <input
                          type="number"
                          min="0"
                          value={packageForm.discounted_price}
                          onChange={(event) =>
                            updatePackage(
                              "discounted_price",
                              event.target.value,
                            )
                          }
                          className={inputClass}
                          placeholder="45000"
                        />
                      </label>

                      <label className="block text-sm font-medium text-[#526158]">
                        Duration
                        <input
                          value={packageForm.duration}
                          onChange={(event) =>
                            updatePackage("duration", event.target.value)
                          }
                          className={inputClass}
                          placeholder="e.g. 4–5 hours"
                        />
                      </label>

                      <label className="block text-sm font-medium text-[#526158]">
                        Image URL
                        <input
                          value={packageForm.image_url}
                          onChange={(event) =>
                            updatePackage("image_url", event.target.value)
                          }
                          className={inputClass}
                          placeholder="https://..."
                        />
                      </label>

                      <label className="block text-sm font-medium text-[#526158]">
                        Offer Start Date
                        <input
                          type="date"
                          value={packageForm.offer_start_date}
                          onChange={(event) =>
                            updatePackage(
                              "offer_start_date",
                              event.target.value,
                            )
                          }
                          className={inputClass}
                        />
                      </label>

                      <label className="block text-sm font-medium text-[#526158]">
                        Offer Expiry Date
                        <input
                          type="date"
                          value={packageForm.offer_expiry_date}
                          onChange={(event) =>
                            updatePackage(
                              "offer_expiry_date",
                              event.target.value,
                            )
                          }
                          className={inputClass}
                        />
                      </label>
                    </div>

                    <label className="block text-sm font-medium text-[#526158]">
                      Description *
                      <textarea
                        required
                        rows={3}
                        value={packageForm.description}
                        onChange={(event) =>
                          updatePackage("description", event.target.value)
                        }
                        className={inputClass}
                        placeholder="Describe this bridal package..."
                      />
                    </label>

                    <label className="block text-sm font-medium text-[#526158]">
                      Included Services
                      <textarea
                        rows={4}
                        value={packageForm.included_services}
                        onChange={(event) =>
                          updatePackage(
                            "included_services",
                            event.target.value,
                          )
                        }
                        className={inputClass}
                        placeholder={"HD Makeup\nHairstyling\nSkin Preparation"}
                      />
                      <span className="mt-1 block text-xs font-normal text-[#89938C]">
                        Write one service per line.
                      </span>
                    </label>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="flex items-center gap-3 rounded-xl bg-[#F5F7F4] p-3 text-sm text-[#29483D]">
                        <input
                          type="checkbox"
                          checked={packageForm.is_active}
                          onChange={(event) =>
                            updatePackage("is_active", event.target.checked)
                          }
                          className="size-4 accent-[#29483D]"
                        />
                        Active package
                      </label>

                      <label className="flex items-center gap-3 rounded-xl bg-[#F5F7F4] p-3 text-sm text-[#29483D]">
                        <input
                          type="checkbox"
                          checked={packageForm.is_featured}
                          onChange={(event) =>
                            updatePackage("is_featured", event.target.checked)
                          }
                          className="size-4 accent-[#29483D]"
                        />
                        Featured package
                      </label>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <label className="block text-sm font-medium text-[#526158] sm:col-span-2">
                        Event Name *
                        <input
                          required
                          value={eventForm.title}
                          onChange={(event) =>
                            updateEvent("title", event.target.value)
                          }
                          className={inputClass}
                          placeholder="e.g. Bridal Makeup Masterclass"
                        />
                      </label>

                      <label className="block text-sm font-medium text-[#526158]">
                        Start Date & Time *
                        <input
                          required
                          type="datetime-local"
                          value={eventForm.starts_at}
                          onChange={(event) =>
                            updateEvent("starts_at", event.target.value)
                          }
                          className={inputClass}
                        />
                      </label>

                      <label className="block text-sm font-medium text-[#526158]">
                        End Date & Time
                        <input
                          type="datetime-local"
                          value={eventForm.ends_at}
                          onChange={(event) =>
                            updateEvent("ends_at", event.target.value)
                          }
                          className={inputClass}
                        />
                      </label>

                      <label className="block text-sm font-medium text-[#526158]">
                        Location *
                        <input
                          required
                          value={eventForm.location}
                          onChange={(event) =>
                            updateEvent("location", event.target.value)
                          }
                          className={inputClass}
                          placeholder="e.g. Lush Beauty Salon"
                        />
                      </label>

                      <label className="block text-sm font-medium text-[#526158]">
                        Image URL
                        <input
                          value={eventForm.image_url}
                          onChange={(event) =>
                            updateEvent("image_url", event.target.value)
                          }
                          className={inputClass}
                          placeholder="https://..."
                        />
                      </label>
                    </div>

                    <label className="block text-sm font-medium text-[#526158]">
                      Event Description *
                      <textarea
                        required
                        rows={3}
                        value={eventForm.description}
                        onChange={(event) =>
                          updateEvent("description", event.target.value)
                        }
                        className={inputClass}
                        placeholder="Describe the event..."
                      />
                    </label>

                    <div className="rounded-2xl border border-[#E9EDE8] p-4">
                      <p className="text-sm font-semibold text-[#29483D]">
                        Assign Branches
                      </p>
                      <p className="mt-1 text-xs text-[#89938C]">
                        Select one or more branches for this event.
                      </p>

                      <div className="mt-3 grid gap-2 sm:grid-cols-2">
                        {branches.map((branch: Branch) => (
                          <label
                            key={branch.id}
                            className="flex cursor-pointer items-center gap-3 rounded-xl bg-[#F5F7F4] p-3 text-sm text-[#29483D]"
                          >
                            <input
                              type="checkbox"
                              checked={eventForm.branch_ids.includes(
                                branch.id,
                              )}
                              onChange={() => toggleBranch(branch.id)}
                              className="size-4 accent-[#29483D]"
                            />
                            <MapPin className="size-4 text-[#89938C]" />
                            {branch.name}
                          </label>
                        ))}
                      </div>

                      {branches.length === 0 && (
                        <p className="mt-3 text-sm text-amber-700">
                          No active branches found.
                        </p>
                      )}
                    </div>

                    <div className="rounded-2xl border border-[#E9EDE8] p-4">
                      <p className="text-sm font-semibold text-[#29483D]">
                        Event Entry
                      </p>

                      <label className="mt-3 flex items-center gap-3 text-sm text-[#29483D]">
                        <input
                          type="checkbox"
                          checked={eventForm.is_free}
                          onChange={(event) =>
                            updateEvent("is_free", event.target.checked)
                          }
                          className="size-4 accent-[#29483D]"
                        />
                        This is a free event
                      </label>

                      {!eventForm.is_free && (
                        <label className="mt-3 block text-sm font-medium text-[#526158]">
                          Ticket Price (PKR) *
                          <input
                            required
                            type="number"
                            min="0"
                            value={eventForm.ticket_price}
                            onChange={(event) =>
                              updateEvent("ticket_price", event.target.value)
                            }
                            className={inputClass}
                            placeholder="1000"
                          />
                        </label>
                      )}
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <label className="block text-sm font-medium text-[#526158]">
                        Registration Deadline
                        <input
                          type="datetime-local"
                          value={eventForm.registration_deadline}
                          onChange={(event) =>
                            updateEvent(
                              "registration_deadline",
                              event.target.value,
                            )
                          }
                          className={inputClass}
                        />
                      </label>

                      <label className="block text-sm font-medium text-[#526158]">
                        WhatsApp Phone
                        <input
                          value={eventForm.whatsapp_phone}
                          onChange={(event) =>
                            updateEvent("whatsapp_phone", event.target.value)
                          }
                          className={inputClass}
                          placeholder="923001234567"
                        />
                      </label>

                      <label className="block text-sm font-medium text-[#526158] sm:col-span-2">
                        Registration URL
                        <input
                          type="url"
                          value={eventForm.registration_url}
                          onChange={(event) =>
                            updateEvent("registration_url", event.target.value)
                          }
                          className={inputClass}
                          placeholder="https://..."
                        />
                      </label>
                    </div>

                    <label className="flex items-center gap-3 rounded-xl bg-[#F5F7F4] p-3 text-sm text-[#29483D]">
                      <input
                        type="checkbox"
                        checked={eventForm.is_active}
                        onChange={(event) =>
                          updateEvent("is_active", event.target.checked)
                        }
                        className="size-4 accent-[#29483D]"
                      />
                      Show this event as active
                    </label>
                  </>
                )}

                {errorMessage && (
                  <p className="rounded-xl bg-red-50 p-3 text-sm text-red-600">
                    {errorMessage}
                  </p>
                )}

                <div className="flex flex-wrap justify-end gap-2 border-t border-[#EEF0EC] pt-4">
                  <button
                    type="button"
                    onClick={closeModal}
                    disabled={isSaving}
                    className="min-h-10 rounded-full border border-[#DDE4DD] px-5 text-sm font-medium text-[#526158]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSaving}
                    className="inline-flex min-h-10 items-center gap-2 rounded-full bg-[#29483D] px-5 text-sm font-medium text-white disabled:opacity-60"
                  >
                    {isSaving ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <Save className="size-4" />
                    )}
                    {modal === "edit" ? "Save Changes" : "Create"}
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
