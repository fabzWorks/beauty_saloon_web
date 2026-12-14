import { useQuery } from "@tanstack/react-query";
import {
  AlertCircle,
  CalendarCheck,
  CalendarDays,
  ChevronRight,
  Clock,
  TrendingUp,
  XCircle,
} from "lucide-react";
import type { BookingRow, BookingStatus } from "@/features/booking/api/bookings.functions";
import { AppointmentCalendar } from "@/features/admin/components/AppointmentCalendar";
import { DashboardInsights } from "@/features/admin/components/DashboardInsights";
import { SalonLoader } from "@/shared/components/SalonLoader";
import { supabase } from "@/infrastructure/supabase/client";
import type { Json } from "@/infrastructure/supabase/types";

const STATUS_STYLES: Record<BookingStatus, string> = {
  pending: "bg-amber-500/15 text-amber-700 dark:text-amber-400",
  confirmed: "bg-whatsapp/15 text-whatsapp",
  cancelled: "bg-destructive/15 text-destructive",
};

export function DashboardSection({
  counts,
  bookings,
  loading,
  userName,
  userEmail,
  onOpenBookings,
  onFilter,
}: {
  counts: {
    all: number;
    pending: number;
    confirmed: number;
    cancelled: number;
  };
  bookings: BookingRow[];
  loading: boolean;
  userName: string;
  userEmail: string;
  onOpenBookings: () => void;
  onFilter: (status: "all" | BookingStatus) => void;
}) {
  const customersQuery = useQuery({
    queryKey: ["admin-dashboard-customer-count"],
    queryFn: async () => {
      const { count, error } = await supabase
        .from("customers")
        .select("id", { count: "exact", head: true });
      if (error) throw error;
      return count ?? 0;
    },
  });
  const servicesQuery = useQuery({
    queryKey: ["admin-dashboard-service-count"],
    queryFn: async () => {
      const { count, error } = await supabase
        .from("services")
        .select("id", { count: "exact", head: true })
        .eq("is_active", true);
      if (error) throw error;
      return count ?? 0;
    },
  });
  const staffQuery = useQuery({
    queryKey: ["admin-dashboard-staff-count"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("salon_settings")
        .select("settings")
        .eq("id", 1)
        .maybeSingle();
      if (error) throw error;
      const value = data?.settings;
      if (!value || typeof value !== "object" || Array.isArray(value)) return 0;
      const staff = (value as Record<string, Json>)["staff"];
      return Array.isArray(staff)
        ? staff.filter(
            (member) =>
              typeof member === "object" &&
              member !== null &&
              !Array.isArray(member) &&
              member["active"] === true,
          ).length
        : 0;
    },
  });
  const stats = [
    {
      label: "Total Bookings",
      value: counts.all,
      icon: CalendarDays,
      color: "bg-blue-50 text-blue-700",
      filter: "all" as const,
    },
    {
      label: "Pending Bookings",
      value: counts.pending,
      icon: Clock,
      color: "bg-amber-50 text-amber-700",
      filter: "pending" as const,
    },
    {
      label: "Confirmed Bookings",
      value: counts.confirmed,
      icon: CalendarCheck,
      color: "bg-emerald-50 text-emerald-700",
      filter: "confirmed" as const,
    },
    {
      label: "Cancelled Bookings",
      value: counts.cancelled,
      icon: XCircle,
      color: "bg-red-50 text-red-700",
      filter: "cancelled" as const,
    },
  ];

  return (
    <div className="mx-auto max-w-[1400px]">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-[#9A8B70]">Lush Beauty Salon</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-[#29483D]">
            Dashboard Overview
          </h1>
          <p className="mt-2 text-sm text-[#89938C]">
            Welcome back, {userName}. {userEmail ? `Signed in as ${userEmail}. ` : ""}
            Here is your salon&apos;s booking overview.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenBookings}
          className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#29483D] px-5 text-sm font-medium text-white transition hover:bg-[#203C32]"
        >
          View all bookings
          <ChevronRight className="size-4" />
        </button>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <button
              key={stat.label}
              type="button"
              onClick={() => onFilter(stat.filter)}
              className="rounded-2xl border border-[#E9EDE8] bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="flex items-center justify-between">
                <div
                  className={`flex size-11 items-center justify-center rounded-xl ${stat.color}`}
                >
                  <Icon className="size-5" />
                </div>
                <TrendingUp className="size-4 text-[#A5B0A8]" />
              </div>

              <p className="mt-5 text-sm text-[#89938C]">{stat.label}</p>

              <p className="mt-1 text-3xl font-semibold text-[#29483D]">
                {loading ? "—" : stat.value}
              </p>
            </button>
          );
        })}
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        {[
          {
            label: "Customers",
            value: customersQuery.data,
            loading: customersQuery.isLoading,
            detail: "Customer records",
          },
          {
            label: "Active Services",
            value: servicesQuery.data,
            loading: servicesQuery.isLoading,
            detail: "Shown on the website",
          },
          {
            label: "Active Staff",
            value: staffQuery.data,
            loading: staffQuery.isLoading,
            detail: "Salon team directory",
          },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-2xl border border-[#E9EDE8] bg-white p-5 shadow-sm"
          >
            <p className="text-sm text-[#89938C]">{item.label}</p>
            <p className="mt-2 text-3xl font-semibold text-[#29483D]">
              {item.loading ? "—" : (item.value ?? "—")}
            </p>
            <p className="mt-1 text-xs text-[#89938C]">{item.detail}</p>
          </div>
        ))}
      </div>
      {(customersQuery.isError || servicesQuery.isError || staffQuery.isError) && (
        <p
          role="alert"
          className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800"
        >
          Some salon summary totals could not be loaded. Refresh the dashboard or check your
          connection.
        </p>
      )}

      <DashboardInsights
        bookings={bookings}
        loading={loading}
        onOpenBookings={onOpenBookings}
        onOpenPending={() => onFilter("pending")}
      />

      <AppointmentCalendar bookings={bookings} loading={loading} />

      <div className="mt-8 rounded-2xl border border-[#E9EDE8] bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EEF0EC] px-5 py-5 md:px-7">
          <div>
            <h2 className="text-lg font-semibold text-[#29483D]">Recent Bookings</h2>
            <p className="mt-1 text-xs text-[#89938C]">Latest customer booking requests</p>
          </div>

          <button
            type="button"
            onClick={onOpenBookings}
            className="text-sm font-medium text-[#29483D] hover:underline"
          >
            See all bookings
          </button>
        </div>

        {loading ? (
          <SalonLoader message="Loading recent bookings" />
        ) : bookings.length === 0 ? (
          <p className="py-12 text-center text-sm text-[#89938C]">No bookings available yet.</p>
        ) : (
          <div className="divide-y divide-[#EEF0EC]">
            {bookings.slice(0, 5).map((booking) => (
              <div
                key={booking.id}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 md:px-7"
              >
                <div>
                  <p className="font-medium text-[#29483D]">{booking.customer_name}</p>
                  <p className="mt-1 text-xs text-[#89938C]">
                    {booking.service_name} · {booking.booking_date}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-medium ${STATUS_STYLES[booking.status]}`}
                  >
                    {booking.status}
                  </span>
                  <span className="text-xs text-[#89938C]">{booking.slot || "Flexible"}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="mt-6 rounded-2xl border border-[#E9EDE8] bg-[#EAF0EB] p-5 md:p-6">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-white p-3 text-[#29483D]">
            <AlertCircle className="size-5" />
          </div>
          <div>
            <h3 className="font-semibold text-[#29483D]">Booking management</h3>
            <p className="mt-1 text-sm leading-6 text-[#68766D]">
              Review pending requests, confirm appointments and contact customers directly through
              WhatsApp.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
