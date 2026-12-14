import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Search, Pencil, Trash2, Eye, X, Save, Users, Phone, FileText } from "lucide-react";

import { supabase } from "@/infrastructure/supabase/client";
import type { Tables } from "@/infrastructure/supabase/types";
import { SalonLoader } from "@/shared/components/SalonLoader";

type Customer = Tables<"customers">;
type CustomerBooking = Pick<
  Tables<"bookings">,
  "phone" | "reference" | "service_name" | "booking_date" | "status"
>;

type CustomerForm = {
  name: string;
  phone: string;
  notes: string;
};

type ModalType = "add" | "edit" | "view" | null;

type CustomersSectionProps = {
  initialCustomerId?: string | null;
};

const EMPTY_FORM: CustomerForm = {
  name: "",
  phone: "",
  notes: "",
};

export function CustomersSection({ initialCustomerId }: CustomersSectionProps) {
  const queryClient = useQueryClient();

  const [search, setSearch] = useState("");
  const [modal, setModal] = useState<ModalType>(null);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [form, setForm] = useState<CustomerForm>(EMPTY_FORM);

  const openedCustomerId = useRef<string | null>(null);

  const customersQuery = useQuery({
    queryKey: ["admin-customers"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("customers")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data as Customer[];
    },
  });
  const bookingHistoryQuery = useQuery({
    queryKey: ["admin-customer-booking-history"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("bookings")
        .select("phone, reference, service_name, booking_date, status")
        .order("booking_date", { ascending: false });
      if (error) throw error;
      return (data ?? []) as CustomerBooking[];
    },
  });

  // Open customer details when navigated from a notification.
  useEffect(() => {
    if (!initialCustomerId) {
      openedCustomerId.current = null;
      return;
    }

    if (!customersQuery.data) return;

    if (openedCustomerId.current === initialCustomerId) return;

    const customer = customersQuery.data.find((item) => item.id === initialCustomerId);

    if (customer) {
      openedCustomerId.current = initialCustomerId;
      setSelectedCustomer(customer);
      setModal("view");
    }
  }, [initialCustomerId, customersQuery.data]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      const customerData = {
        name: form.name.trim(),
        phone: form.phone.trim(),
        notes: form.notes.trim() || null,
      };

      if (modal === "edit" && selectedCustomer) {
        const { error } = await supabase
          .from("customers")
          .update(customerData)
          .eq("id", selectedCustomer.id);

        if (error) throw error;
      } else {
        const { error } = await supabase.from("customers").insert(customerData);

        if (error) throw error;
      }
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["admin-customers"],
      });

      setModal(null);
      setSelectedCustomer(null);
      setForm(EMPTY_FORM);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("customers").delete().eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["admin-customers"],
      });
    },
  });

  const customers = customersQuery.data ?? [];
  const bookingCount = (phone: string) =>
    (bookingHistoryQuery.data ?? []).filter(
      (booking) => booking.phone.replace(/\D/g, "") === phone.replace(/\D/g, ""),
    ).length;
  const selectedCustomerBookings = selectedCustomer
    ? (bookingHistoryQuery.data ?? []).filter(
        (booking) => booking.phone.replace(/\D/g, "") === selectedCustomer.phone.replace(/\D/g, ""),
      )
    : [];

  const filteredCustomers = customers.filter((customer) => {
    const value = search.trim().toLowerCase();

    if (!value) return true;

    return (
      customer.name.toLowerCase().includes(value) || customer.phone.toLowerCase().includes(value)
    );
  });

  function openAddModal() {
    setSelectedCustomer(null);
    setForm(EMPTY_FORM);
    saveMutation.reset();
    setModal("add");
  }

  function openEditModal(customer: Customer) {
    setSelectedCustomer(customer);

    setForm({
      name: customer.name,
      phone: customer.phone,
      notes: customer.notes ?? "",
    });

    saveMutation.reset();
    setModal("edit");
  }

  function openViewModal(customer: Customer) {
    setSelectedCustomer(customer);
    setModal("view");
  }

  function closeModal() {
    setModal(null);
    setSelectedCustomer(null);
    setForm(EMPTY_FORM);
    saveMutation.reset();
  }

  function handleSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!form.name.trim() || !form.phone.trim()) return;

    saveMutation.mutate();
  }

  function handleDelete(customer: Customer) {
    const confirmed = window.confirm(`Are you sure you want to delete ${customer.name}?`);

    if (confirmed) {
      deleteMutation.mutate(customer.id);
    }
  }

  return (
    <div className="mx-auto max-w-[1400px]">
      {/* HEADER */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-[#9A8B70]">Management</p>

          <h1 className="mt-1 text-3xl font-semibold text-[#29483D]">Customers</h1>

          <p className="mt-2 text-sm text-[#89938C]">View and manage your salon customers.</p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#29483D] px-5 text-sm font-medium text-white transition hover:bg-[#203C32]"
        >
          <Plus className="size-4" />
          Add Customer
        </button>
      </div>

      {/* TOTAL CUSTOMERS */}
      <div className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-[#E9EDE8] bg-white p-5 shadow-sm">
          <div className="flex size-11 items-center justify-center rounded-xl bg-[#EAF0EB] text-[#29483D]">
            <Users className="size-5" />
          </div>

          <p className="mt-5 text-sm text-[#89938C]">Total Customers</p>

          <p className="mt-1 text-3xl font-semibold text-[#29483D]">
            {customersQuery.isLoading ? "—" : customers.length}
          </p>
        </div>
      </div>

      {/* SEARCH */}
      <div className="mt-6 flex items-center gap-3 rounded-xl border border-[#E9EDE8] bg-white px-4">
        <Search className="size-4 shrink-0 text-[#89938C]" />

        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by customer name or phone..."
          className="min-h-12 w-full bg-transparent text-sm outline-none"
          aria-label="Search customers"
        />

        {search && (
          <button
            type="button"
            onClick={() => setSearch("")}
            className="text-[#89938C] hover:text-[#29483D]"
            aria-label="Clear search"
          >
            <X className="size-4" />
          </button>
        )}
      </div>

      {/* ERROR */}
      {customersQuery.isError && (
        <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          Could not load customers: {customersQuery.error.message}
        </div>
      )}

      {saveMutation.isError && (
        <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          Could not save customer: {saveMutation.error.message}
        </div>
      )}

      {deleteMutation.isError && (
        <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          Could not delete customer: {deleteMutation.error.message}
        </div>
      )}

      {/* CUSTOMER TABLE */}
      <div className="mt-7 overflow-hidden rounded-2xl border border-[#E9EDE8] bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EEF0EC] px-5 py-5 md:px-7">
          <div>
            <h2 className="text-lg font-semibold text-[#29483D]">Customer List</h2>

            <p className="mt-1 text-xs text-[#89938C]">
              {filteredCustomers.length} customers found
            </p>
          </div>
        </div>

        {customersQuery.isLoading ? (
          <SalonLoader message="Loading customers" />
        ) : filteredCustomers.length === 0 ? (
          <div className="px-5 py-16 text-center">
            <Users className="mx-auto size-10 text-[#A5B0A8]" />

            <p className="mt-3 font-medium text-[#29483D]">No customers found</p>

            <p className="mt-1 text-sm text-[#89938C]">
              {search ? "Try another search." : "Add your first customer to get started."}
            </p>
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#F7F9F6] text-xs uppercase tracking-wide text-[#89938C]">
                  <tr>
                    <th className="px-7 py-4 font-medium">Customer</th>
                    <th className="px-7 py-4 font-medium">Phone</th>
                    <th className="px-7 py-4 font-medium">Notes</th>
                    <th className="px-7 py-4 font-medium">Bookings</th>
                    <th className="px-7 py-4 text-right font-medium">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#EEF0EC]">
                  {filteredCustomers.map((customer) => (
                    <tr key={customer.id} className="hover:bg-[#FAFBF9]">
                      <td className="px-7 py-4">
                        <p className="font-medium text-[#29483D]">{customer.name}</p>
                      </td>

                      <td className="px-7 py-4 text-[#68766D]">{customer.phone}</td>

                      <td className="max-w-[260px] truncate px-7 py-4 text-[#89938C]">
                        {customer.notes || "—"}
                      </td>
                      <td className="px-7 py-4 text-[#68766D]">
                        {bookingHistoryQuery.isLoading ? "—" : bookingCount(customer.phone)}
                      </td>

                      <td className="px-7 py-4">
                        <div className="flex justify-end gap-2">
                          <ActionButton label="View" onClick={() => openViewModal(customer)}>
                            <Eye className="size-4" />
                          </ActionButton>

                          <ActionButton label="Edit" onClick={() => openEditModal(customer)}>
                            <Pencil className="size-4" />
                          </ActionButton>

                          <ActionButton
                            label="Delete"
                            danger
                            disabled={deleteMutation.isPending}
                            onClick={() => handleDelete(customer)}
                          >
                            <Trash2 className="size-4" />
                          </ActionButton>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* MOBILE CUSTOMER CARDS */}
            <div className="divide-y divide-[#EEF0EC] md:hidden">
              {filteredCustomers.map((customer) => (
                <div key={customer.id} className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-[#29483D]">{customer.name}</p>

                      <p className="mt-1 text-sm text-[#89938C]">{customer.phone}</p>
                      <p className="mt-1 text-xs text-[#89938C]">
                        {bookingHistoryQuery.isLoading
                          ? "Loading bookings…"
                          : `${bookingCount(customer.phone)} bookings`}
                      </p>
                    </div>

                    <div className="flex gap-1">
                      <ActionButton label="View" onClick={() => openViewModal(customer)}>
                        <Eye className="size-4" />
                      </ActionButton>

                      <ActionButton label="Edit" onClick={() => openEditModal(customer)}>
                        <Pencil className="size-4" />
                      </ActionButton>

                      <ActionButton
                        label="Delete"
                        danger
                        disabled={deleteMutation.isPending}
                        onClick={() => handleDelete(customer)}
                      >
                        <Trash2 className="size-4" />
                      </ActionButton>
                    </div>
                  </div>

                  {customer.notes && (
                    <p className="mt-3 text-sm text-[#89938C]">{customer.notes}</p>
                  )}
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* ADD / EDIT / VIEW MODAL */}
      {modal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/40 p-4">
          <div className="my-auto w-full max-w-lg rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-[#EEF0EC] px-6 py-5">
              <div>
                <h2 className="text-xl font-semibold text-[#29483D]">
                  {modal === "add"
                    ? "Add Customer"
                    : modal === "edit"
                      ? "Edit Customer"
                      : "Customer Details"}
                </h2>

                <p className="mt-1 text-xs text-[#89938C]">
                  {modal === "view" ? "Customer information" : "Enter customer information below."}
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                className="rounded-full p-2 text-[#89938C] hover:bg-[#F2F5F1]"
                aria-label="Close modal"
              >
                <X className="size-5" />
              </button>
            </div>

            {modal === "view" && selectedCustomer ? (
              <div className="space-y-5 p-6">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-[#9A8B70]">
                    Customer Name
                  </p>
                  <p className="mt-1 font-medium text-[#29483D]">{selectedCustomer.name}</p>
                </div>

                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-[#9A8B70]">
                    Phone Number
                  </p>
                  <p className="mt-1 text-[#29483D]">{selectedCustomer.phone}</p>
                </div>

                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-[#9A8B70]">
                    Notes
                  </p>
                  <p className="mt-1 whitespace-pre-wrap text-sm text-[#68766D]">
                    {selectedCustomer.notes || "No notes available."}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-[#9A8B70]">
                    Booking History
                  </p>
                  {bookingHistoryQuery.isLoading ? (
                    <p className="mt-2 text-sm text-[#89938C]">Loading booking history…</p>
                  ) : bookingHistoryQuery.isError ? (
                    <p className="mt-2 text-sm text-red-700">Could not load booking history.</p>
                  ) : selectedCustomerBookings.length === 0 ? (
                    <p className="mt-2 text-sm text-[#89938C]">
                      No bookings linked to this phone number.
                    </p>
                  ) : (
                    <ul className="mt-2 max-h-48 space-y-2 overflow-y-auto">
                      {selectedCustomerBookings.slice(0, 10).map((booking) => (
                        <li key={booking.reference} className="rounded-lg bg-[#F7F9F6] p-3 text-sm">
                          <div className="flex justify-between gap-3">
                            <span className="font-medium text-[#29483D]">
                              {booking.service_name}
                            </span>
                            <span className="capitalize text-[#68766D]">{booking.status}</span>
                          </div>
                          <p className="mt-1 text-xs text-[#89938C]">
                            {booking.booking_date} · {booking.reference}
                          </p>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <button
                  type="button"
                  onClick={closeModal}
                  className="min-h-11 w-full rounded-full bg-[#29483D] px-5 text-sm font-medium text-white hover:bg-[#203C32]"
                >
                  Close
                </button>
              </div>
            ) : (
              <form onSubmit={handleSave} className="space-y-5 p-6">
                <label className="block text-sm">
                  <span className="font-medium text-[#68766D]">Customer Name *</span>

                  <div className="mt-2 flex items-center gap-3 rounded-xl border border-[#E9EDE8] px-4">
                    <Users className="size-4 text-[#89938C]" />

                    <input
                      required
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      placeholder="Enter customer name"
                      className="min-h-12 w-full bg-transparent outline-none"
                    />
                  </div>
                </label>

                <label className="block text-sm">
                  <span className="font-medium text-[#68766D]">Phone Number *</span>

                  <div className="mt-2 flex items-center gap-3 rounded-xl border border-[#E9EDE8] px-4">
                    <Phone className="size-4 text-[#89938C]" />

                    <input
                      required
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      placeholder="e.g. 03XXXXXXXXX"
                      className="min-h-12 w-full bg-transparent outline-none"
                    />
                  </div>
                </label>

                <label className="block text-sm">
                  <span className="font-medium text-[#68766D]">Notes</span>

                  <div className="mt-2 flex items-start gap-3 rounded-xl border border-[#E9EDE8] px-4">
                    <FileText className="mt-4 size-4 shrink-0 text-[#89938C]" />

                    <textarea
                      value={form.notes}
                      onChange={(e) => setForm({ ...form, notes: e.target.value })}
                      rows={4}
                      placeholder="Optional customer notes..."
                      className="w-full resize-none bg-transparent py-3 outline-none"
                    />
                  </div>
                </label>

                {saveMutation.isError && (
                  <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                    {saveMutation.error.message}
                  </p>
                )}

                <div className="flex flex-wrap gap-3 pt-2">
                  <button
                    type="button"
                    onClick={closeModal}
                    className="min-h-11 flex-1 rounded-full border border-[#DDE4DD] px-5 text-sm font-medium text-[#68766D] hover:bg-[#F5F7F4]"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={saveMutation.isPending}
                    className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full bg-[#29483D] px-5 text-sm font-medium text-white hover:bg-[#203C32] disabled:opacity-60"
                  >
                    {saveMutation.isPending ? (
                      <SalonLoader variant="inline" message="Saving customer" />
                    ) : (
                      <Save className="size-4" />
                    )}

                    {modal === "add" ? "Add Customer" : "Save Changes"}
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

function ActionButton({
  children,
  label,
  onClick,
  danger = false,
  disabled = false,
}: {
  children: React.ReactNode;
  label: string;
  onClick: () => void;
  danger?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={`flex size-9 items-center justify-center rounded-lg transition disabled:opacity-50 ${
        danger
          ? "text-red-500 hover:bg-red-50"
          : "text-[#68766D] hover:bg-[#EAF0EB] hover:text-[#29483D]"
      }`}
    >
      {children}
    </button>
  );
}
