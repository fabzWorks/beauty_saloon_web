
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ServicesSection } from "@/components/admin/ServicesSection";
import { MonthlyAnalyticsSection } from "@/components/admin/MonthlyAnalyticsSection";
import { ExpensesSection } from "@/components/admin/ExpensesSection";
import { AppointmentCalendar } from "@/components/admin/AppointmentCalendar";
import { DashboardInsights } from "@/components/admin/DashboardInsights";
import { BranchesSection } from "@/components/admin/BranchesSection";
import { CustomersSection } from "@/components/admin/CustomersSection";
import { BridalPackagesSection } from "@/components/admin/BridalPackagesSection";
import { SettingsSection } from "@/components/admin/SettingsSection";
import { NotificationsSection } from "@/components/admin/NotificationsSection";
import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationResult,
} from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import {
  Wallet,
  CalendarDays,
  CheckCircle2,
  Clock,
  Download,
  Loader2,
  LogOut,
  MessageCircle,
  MessageSquareText,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  XCircle,
  LayoutDashboard,
  Scissors,
  Gem,
  MapPin,
  Users,
  Settings,
  Menu,
  X,
  ChevronRight,
  TrendingUp,
  CalendarCheck,
  AlertCircle,
  Bell,
} from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import {
  getIsAdmin,
  listBookings,
  updateBooking,
} from "@/lib/bookings.functions";
import type {
  BookingRow,
  BookingStatus,
} from "@/lib/bookings.functions";
import { pkr } from "@/lib/payments";
import { bookingsToCsv, downloadCsv } from "@/lib/csv";
import {
  DEFAULT_TEMPLATES,
  TEMPLATE_TOKENS,
  loadTemplates,
  renderTemplate,
  saveTemplates,
} from "@/lib/wa-templates";
import { waLink } from "@/lib/salon";
import { NotificationsBell } from "@/components/site/NotificationsBell";
import type { AppNotification } from "@/lib/notifications";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({
    meta: [
      { title: "Admin Dashboard | Lush Beauty Salon" },
      {
        name: "description",
        content: "Lush Beauty Salon administration dashboard.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminPage,
  errorComponent: ({ error }) => (
    <div
      role="alert"
      className="mx-auto max-w-2xl px-4 py-20 text-center text-sm text-destructive"
    >
      {error.message}
    </div>
  ),
  notFoundComponent: () => (
    <div className="px-4 py-20 text-center">Not found.</div>
  ),
});

const STATUS_STYLES: Record<BookingStatus, string> = {
  pending: "bg-amber-500/15 text-amber-700 dark:text-amber-400",
  confirmed: "bg-whatsapp/15 text-whatsapp",
  cancelled: "bg-destructive/15 text-destructive",
};

type AdminSection =
  | "dashboard"
  | "bookings"
  | "services"
  | "bridal-events"
  | "branches"
  | "customers"
  | "expenses"
  | "monthly-analytics"
  | "settings"
  | "notifications";

type BookingUpdateVariables = {
  id: string;
  status?: BookingStatus;
  whatsappSent?: boolean;
};

type BookingMutation = UseMutationResult<
  Awaited<ReturnType<typeof updateBooking>>,
  Error,
  BookingUpdateVariables,
  unknown
>;

const NAV_ITEMS: {
  id: AdminSection;
  label: string;
  icon: typeof LayoutDashboard;
}[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "bookings", label: "Bookings", icon: CalendarDays },
  { id: "services", label: "Services", icon: Scissors },
  { id: "bridal-events", label: "Bridal & Events", icon: Gem },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "expenses", label: "Expenses & Profit", icon: Wallet },
  { id: "monthly-analytics", label: "Monthly Analytics", icon: TrendingUp },
  { id: "branches", label: "Branches", icon: MapPin },
  { id: "customers", label: "Customers", icon: Users },
  { id: "settings", label: "Settings", icon: Settings },
];

function AdminPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const fetchIsAdmin = useServerFn(getIsAdmin);
  const fetchBookings = useServerFn(listBookings);
  const saveBooking = useServerFn(updateBooking);

  const [section, setSection] = useState<AdminSection>("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | BookingStatus>("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const [selectedBookingId, setSelectedBookingId] =
    useState<string | null>(null);

  const [selectedCustomerId, setSelectedCustomerId] =
    useState<string | null>(null);

  const [customerOpenKey, setCustomerOpenKey] = useState(0);

  const [showTemplates, setShowTemplates] = useState(false);
  const [templates, setTemplates] =
    useState<Record<BookingStatus, string>>(DEFAULT_TEMPLATES);
  const [savedAt, setSavedAt] = useState<string | null>(null);

  useEffect(() => {
    setTemplates(loadTemplates());
  }, []);

  const adminQuery = useQuery({
    queryKey: ["is-admin"],
    queryFn: () => fetchIsAdmin({}),
  });

  const isAdmin = adminQuery.data?.isAdmin ?? false;

  const bookingsQuery = useQuery({
    queryKey: ["bookings"],
    queryFn: () => fetchBookings({}),
    enabled: isAdmin,
  });

  const mutation = useMutation<
    Awaited<ReturnType<typeof updateBooking>>,
    Error,
    BookingUpdateVariables
  >({
    mutationFn: (vars) => saveBooking({ data: vars }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bookings"] });
    },
  });

  const bookings = bookingsQuery.data?.bookings ?? [];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();

    return bookings.filter((b) => {
      if (filter !== "all" && b.status !== filter) return false;
      if (from && b.booking_date < from) return false;
      if (to && b.booking_date > to) return false;

      if (!q) return true;

      return [
        b.reference,
        b.customer_name,
        b.phone,
        b.service_name,
      ].some((v) => String(v).toLowerCase().includes(q));
    });
  }, [bookings, query, filter, from, to]);

  const counts = useMemo(
    () => ({
      all: bookings.length,
      pending: bookings.filter((b) => b.status === "pending").length,
      confirmed: bookings.filter((b) => b.status === "confirmed").length,
      cancelled: bookings.filter((b) => b.status === "cancelled").length,
    }),
    [bookings],
  );

  async function handleLogout() {
    await supabase.auth.signOut();
    queryClient.clear();
    void navigate({ to: "/auth" });
  }

  function openSection(nextSection: AdminSection) {
    if (nextSection !== "bookings") {
      setSelectedBookingId(null);
    }

    if (nextSection !== "customers") {
      setSelectedCustomerId(null);
    }

    setSection(nextSection);
    setSidebarOpen(false);
  }

  function handleOpenNotification(notification: AppNotification) {
    if (notification.bookingId) {
      setSelectedBookingId(notification.bookingId);
      setSelectedCustomerId(null);

      setQuery("");
      setFilter("all");
      setFrom("");
      setTo("");

      openSection("bookings");
      return;
    }

    if (notification.customerId) {
      setSelectedCustomerId(notification.customerId);
      setSelectedBookingId(null);
      setCustomerOpenKey((current) => current + 1);

      openSection("customers");
      return;
    }

    openSection("notifications");
  }

  if (adminQuery.isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F8F6]">
        <Loader2 className="size-8 animate-spin text-[#29483D]" />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F8F6] px-4">
        <section className="w-full max-w-md rounded-2xl border border-border bg-card p-8 text-center shadow-sm">
          <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-destructive/10">
            <LogOut className="size-7 text-destructive" />
          </div>

          <h1 className="mt-5 text-2xl font-semibold">
            Admin access required
          </h1>

          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            Your account is signed in but has no admin role yet.
            Ask the salon owner to grant admin access to this account.
          </p>

          <button
            type="button"
            onClick={handleLogout}
            className="mt-6 inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#29483D] px-6 text-sm font-medium text-white"
          >
            <LogOut className="size-4" />
            Sign out
          </button>
        </section>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F8F6] text-[#26352F]">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#203C32] text-white shadow-sm">
        <div className="flex h-[72px] items-center justify-between px-4 md:px-7">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="rounded-lg p-2 hover:bg-white/10 lg:hidden"
              aria-label="Toggle sidebar"
            >
              {sidebarOpen ? (
                <X className="size-5" />
              ) : (
                <Menu className="size-5" />
              )}
            </button>

            <div className="flex size-10 items-center justify-center rounded-xl bg-[#D7C5A2] text-[#203C32]">
              <Scissors className="size-5" />
            </div>

            <div>
              <h1 className="font-serif text-lg font-semibold tracking-wide">
                LUSH BEAUTY SALON
              </h1>
              <p className="text-[10px] tracking-[0.22em] text-[#D7C5A2]">
                ADMIN PANEL
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 md:gap-5">
            <div className="hidden items-center gap-2 sm:flex">
              <div className="flex size-9 items-center justify-center rounded-full bg-white/10">
                <Users className="size-4" />
              </div>
              <div>
                <p className="text-sm font-medium">Administrator</p>
                <p className="text-[11px] text-white/60">
                  Salon Management
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="rounded-full bg-white/10 p-2">
                <NotificationsBell
                  onOpenNotification={handleOpenNotification}
                />
              </div>

              <button
                type="button"
                onClick={handleLogout}
                className="hidden min-h-10 items-center gap-2 rounded-full border border-white/25 px-4 text-sm font-medium transition hover:bg-white/10 sm:inline-flex"
              >
                <LogOut className="size-4" />
                Logout
              </button>

              <button
                type="button"
                onClick={handleLogout}
                className="rounded-full p-2 hover:bg-white/10 sm:hidden"
                aria-label="Logout"
              >
                <LogOut className="size-5" />
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="flex min-h-[calc(100vh-72px)]">
        {sidebarOpen && (
          <button
            type="button"
            aria-label="Close sidebar"
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 z-30 bg-black/40 lg:hidden"
          />
        )}

        <aside
          className={`fixed bottom-0 left-0 top-[72px] z-30 flex w-[260px] flex-col border-r border-[#E8EBE6] bg-white transition-transform duration-200 lg:sticky lg:top-[72px] lg:h-[calc(100vh-72px)] lg:translate-x-0 ${
            sidebarOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="border-b border-[#EEF0EC] px-6 py-6">
            <p className="text-xs font-semibold uppercase tracking-[0.15em] text-[#9A8B70]">
              Main Menu
            </p>
          </div>

          <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => openSection(item.id)}
                  className={`flex min-h-12 w-full items-center gap-3 rounded-xl px-4 text-left text-sm font-medium transition ${
                    active
                      ? "bg-[#E9EFEA] text-[#29483D]"
                      : "text-[#65716A] hover:bg-[#F5F7F4] hover:text-[#29483D]"
                  }`}
                >
                  <Icon className="size-[19px]" />
                  <span>{item.label}</span>

                  {item.id === "bookings" && counts.pending > 0 && (
                    <span className="ml-auto rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                      {counts.pending}
                    </span>
                  )}

                  {active && (
                    <ChevronRight className="ml-auto size-4" />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="border-t border-[#EEF0EC] p-4">
            <div className="mb-3 rounded-xl bg-[#F5F7F4] p-3">
              <p className="text-xs font-medium text-[#29483D]">
                Lush Beauty Salon
              </p>
              <p className="mt-1 text-[11px] text-[#87918A]">
                Management Dashboard
              </p>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="flex min-h-11 w-full items-center gap-3 rounded-xl px-4 text-sm font-medium text-red-600 transition hover:bg-red-50"
            >
              <LogOut className="size-[18px]" />
              Logout
            </button>
          </div>
        </aside>

        <main className="min-w-0 flex-1 px-4 py-7 md:px-7 md:py-9 lg:px-10">
          {section === "dashboard" && (
            <DashboardSection
              counts={counts}
              bookings={bookings}
              loading={bookingsQuery.isLoading}
              onOpenBookings={() => openSection("bookings")}
              onFilter={(status) => {
                setFilter(status);
                openSection("bookings");
              }}
            />
          )}

          {section === "bookings" && (
            <BookingsSection
              bookings={filtered}
              allBookings={bookings}
              counts={counts}
              loading={bookingsQuery.isLoading}
              fetching={bookingsQuery.isFetching}
              onRefresh={() => void bookingsQuery.refetch()}
              query={query}
              setQuery={setQuery}
              filter={filter}
              setFilter={setFilter}
              from={from}
              setFrom={setFrom}
              to={to}
              setTo={setTo}
              onClearDates={() => {
                setFrom("");
                setTo("");
              }}
              showTemplates={showTemplates}
              setShowTemplates={setShowTemplates}
              templates={templates}
              setTemplates={setTemplates}
              savedAt={savedAt}
              setSavedAt={setSavedAt}
              onSaveTemplates={() => saveTemplates(templates)}
              onResetTemplates={() => {
                const defaults = { ...DEFAULT_TEMPLATES };
                setTemplates(defaults);
                saveTemplates(defaults);
              }}
              onExport={() =>
                downloadCsv(
                  `lush-bookings-${new Date().toISOString().slice(0, 10)}.csv`,
                  bookingsToCsv(filtered),
                )
              }
              mutation={mutation}
              selectedBookingId={selectedBookingId}
            />
          )}

          {section === "services" && <ServicesSection />}

          {section === "bridal-events" && <BridalPackagesSection />}

          {section === "branches" && <BranchesSection />}

          {section === "expenses" && <ExpensesSection />}

          {section === "customers" && (
            <CustomersSection
              key={customerOpenKey}
              initialCustomerId={selectedCustomerId}
            />
          )}

          {section === "notifications" && (
            <NotificationsSection
              onOpenNotification={handleOpenNotification}
            />
          )}

          {section === "monthly-analytics" && (
            <MonthlyAnalyticsSection
              bookings={bookings}
              loading={bookingsQuery.isLoading}
            />
          )}

          {section === "settings" && <SettingsSection />}
        </main>
      </div>
    </div>
  );
}

function DashboardSection({
  counts,
  bookings,
  loading,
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
  onOpenBookings: () => void;
  onFilter: (status: "all" | BookingStatus) => void;
}) {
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
          <p className="text-sm font-medium text-[#9A8B70]">
            Lush Beauty Salon
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-[#29483D]">
            Dashboard Overview
          </h1>
          <p className="mt-2 text-sm text-[#89938C]">
            Welcome back! Here is your salon&apos;s booking overview.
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

              <p className="mt-5 text-sm text-[#87918A]">
                {stat.label}
              </p>

              <p className="mt-1 text-3xl font-semibold text-[#29483D]">
                {loading ? "—" : stat.value}
              </p>
            </button>
          );
        })}
      </div>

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
            <h2 className="text-lg font-semibold text-[#29483D]">
              Recent Bookings
            </h2>
            <p className="mt-1 text-xs text-[#89938C]">
              Latest customer booking requests
            </p>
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
          <div className="flex justify-center py-12">
            <Loader2 className="size-6 animate-spin text-[#29483D]" />
          </div>
        ) : bookings.length === 0 ? (
          <p className="py-12 text-center text-sm text-[#89938C]">
            No bookings available yet.
          </p>
        ) : (
          <div className="divide-y divide-[#EEF0EC]">
            {bookings.slice(0, 5).map((booking) => (
              <div
                key={booking.id}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 md:px-7"
              >
                <div>
                  <p className="font-medium text-[#29483D]">
                    {booking.customer_name}
                  </p>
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
                  <span className="text-xs text-[#89938C]">
                    {booking.slot || "Flexible"}
                  </span>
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
            <h3 className="font-semibold text-[#29483D]">
              Booking management
            </h3>
            <p className="mt-1 text-sm leading-6 text-[#68766D]">
              Review pending requests, confirm appointments and contact
              customers directly through WhatsApp.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function BookingsSection({
  bookings,
  allBookings,
  counts,
  loading,
  fetching,
  onRefresh,
  query,
  setQuery,
  filter,
  setFilter,
  from,
  setFrom,
  to,
  setTo,
  onClearDates,
  showTemplates,
  setShowTemplates,
  templates,
  setTemplates,
  savedAt,
  setSavedAt,
  onSaveTemplates,
  onResetTemplates,
  onExport,
  mutation,
  selectedBookingId,
}: {
  bookings: BookingRow[];
  allBookings: BookingRow[];
  counts: {
    all: number;
    pending: number;
    confirmed: number;
    cancelled: number;
  };
  loading: boolean;
  fetching: boolean;
  onRefresh: () => void;
  query: string;
  setQuery: (v: string) => void;
  filter: "all" | BookingStatus;
  setFilter: (v: "all" | BookingStatus) => void;
  from: string;
  setFrom: (v: string) => void;
  to: string;
  setTo: (v: string) => void;
  onClearDates: () => void;
  showTemplates: boolean;
  setShowTemplates: (v: boolean | ((old: boolean) => boolean)) => void;
  templates: Record<BookingStatus, string>;
  setTemplates: React.Dispatch<
    React.SetStateAction<Record<BookingStatus, string>>
  >;
  savedAt: string | null;
  setSavedAt: (v: string | null) => void;
  onSaveTemplates: () => void;
  onResetTemplates: () => void;
  onExport: () => void;
  mutation: BookingMutation;
  selectedBookingId: string | null;
}) {
  useEffect(() => {
    if (!selectedBookingId || loading) return;

    const element = document.getElementById(
      `booking-${selectedBookingId}`,
    );

    element?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  }, [selectedBookingId, loading, bookings]);

  return (
    <div className="mx-auto max-w-[1400px]">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-[#9A8B70]">
            Management
          </p>
          <h1 className="mt-1 text-3xl font-semibold text-[#29483D]">
            Bookings
          </h1>
          <p className="mt-2 text-sm text-[#89938C]">
            Review and manage customer appointments.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setShowTemplates((v) => !v)}
            className="inline-flex min-h-10 items-center gap-2 rounded-full border border-[#DDE4DD] bg-white px-4 text-sm font-medium hover:bg-[#F2F5F1]"
          >
            <MessageSquareText className="size-4" />
            Templates
          </button>

          <button
            type="button"
            onClick={onExport}
            className="inline-flex min-h-10 items-center gap-2 rounded-full border border-[#DDE4DD] bg-white px-4 text-sm font-medium hover:bg-[#F2F5F1]"
          >
            <Download className="size-4" />
            Export CSV
          </button>

          <button
            type="button"
            onClick={onRefresh}
            className="inline-flex min-h-10 items-center gap-2 rounded-full bg-[#29483D] px-4 text-sm font-medium text-white hover:bg-[#203C32]"
          >
            <RefreshCw
              className={`size-4 ${fetching ? "animate-spin" : ""}`}
            />
            Refresh
          </button>
        </div>
      </div>

      <div className="mt-7 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {(["all", "pending", "confirmed", "cancelled"] as const).map(
          (key) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`rounded-2xl border p-4 text-left transition ${
                filter === key
                  ? "border-[#29483D] bg-[#EAF0EB]"
                  : "border-[#E9EDE8] bg-white hover:bg-[#F5F7F4]"
              }`}
            >
              <p className="text-xs uppercase tracking-wide text-[#89938C]">
                {key === "all" ? "Total bookings" : `${key} bookings`}
              </p>
              <p className="mt-2 text-2xl font-semibold text-[#29483D]">
                {counts[key]}
              </p>
            </button>
          ),
        )}
      </div>

      <div className="mt-6 flex items-center gap-3 rounded-xl border border-[#E4E9E3] bg-white px-4">
        <Search className="size-4 shrink-0 text-[#89938C]" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by reference, name, phone or service"
          className="min-h-12 w-full bg-transparent text-sm outline-none"
          aria-label="Search bookings"
        />
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
        <label className="flex items-center gap-2">
          <span className="text-[#89938C]">From</span>
          <input
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className="min-h-10 rounded-full border border-[#E4E9E3] bg-white px-4"
          />
        </label>

        <label className="flex items-center gap-2">
          <span className="text-[#89938C]">To</span>
          <input
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className="min-h-10 rounded-full border border-[#E4E9E3] bg-white px-4"
          />
        </label>

        {(from || to) && (
          <button
            type="button"
            onClick={onClearDates}
            className="text-sm font-medium text-[#29483D] underline underline-offset-4"
          >
            Clear dates
          </button>
        )}

        <span className="text-[#89938C]">
          {bookings.length} of {allBookings.length} shown
        </span>
      </div>

      {showTemplates && (
        <div className="mt-6 rounded-2xl border border-[#E4E9E3] bg-white p-5 md:p-6">
          <h2 className="text-lg font-semibold text-[#29483D]">
            WhatsApp Message Templates
          </h2>

          <p className="mt-1 text-xs text-[#89938C]">
            Available tokens: {TEMPLATE_TOKENS.join(" ")}
          </p>

          <div className="mt-4 grid gap-4 md:grid-cols-3">
            {(["pending", "confirmed", "cancelled"] as const).map(
              (status) => (
                <label key={status} className="block text-sm">
                  <span className="capitalize text-[#68766D]">
                    {status}
                  </span>
                  <textarea
                    value={templates[status]}
                    onChange={(e) =>
                      setTemplates((t) => ({
                        ...t,
                        [status]: e.target.value,
                      }))
                    }
                    rows={6}
                    className="mt-2 w-full rounded-xl border border-[#E4E9E3] bg-[#FAFBF9] p-3 text-sm outline-none focus:border-[#29483D]"
                  />
                </label>
              ),
            )}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => {
                onSaveTemplates();
                setSavedAt(new Date().toLocaleTimeString());
              }}
              className="inline-flex min-h-10 items-center gap-2 rounded-full bg-[#29483D] px-5 text-sm font-medium text-white"
            >
              <Save className="size-4" />
              Save templates
            </button>

            <button
              type="button"
              onClick={() => {
                onResetTemplates();
                setSavedAt(new Date().toLocaleTimeString());
              }}
              className="inline-flex min-h-10 items-center gap-2 rounded-full border border-[#DDE4DD] px-5 text-sm font-medium hover:bg-[#F5F7F4]"
            >
              <RotateCcw className="size-4" />
              Reset defaults
            </button>

            {savedAt && (
              <span className="text-xs text-[#89938C]">
                Saved at {savedAt}
              </span>
            )}
          </div>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="size-7 animate-spin text-[#29483D]" />
        </div>
      ) : bookings.length === 0 ? (
        <div className="mt-7 rounded-2xl border border-[#E9EDE8] bg-white py-16 text-center">
          <CalendarDays className="mx-auto size-9 text-[#A5B0A8]" />
          <p className="mt-3 font-medium text-[#29483D]">
            No bookings found
          </p>
          <p className="mt-1 text-sm text-[#89938C]">
            Try changing your search or filters.
          </p>
        </div>
      ) : (
        <div className="mt-7 space-y-4">
          {bookings.map((booking) => (
            <BookingCard
              key={booking.id}
              booking={booking}
              template={templates[booking.status]}
              selected={booking.id === selectedBookingId}
              busy={
                mutation.isPending &&
                mutation.variables?.id === booking.id
              }
              onUpdate={(vars) =>
                mutation.mutate({ id: booking.id, ...vars })
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}

function BookingCard({
  booking,
  template,
  busy,
  selected,
  onUpdate,
}: {
  booking: BookingRow;
  template: string;
  busy: boolean;
  selected: boolean;
  onUpdate: (vars: {
    status?: BookingStatus;
    whatsappSent?: boolean;
  }) => void;
}) {
  const message = renderTemplate(
    template || DEFAULT_TEMPLATES[booking.status],
    booking,
  );

  return (
    <article
      id={`booking-${booking.id}`}
      className={`rounded-2xl border bg-white p-5 shadow-sm transition md:p-6 ${
        selected
          ? "border-[#29483D] ring-2 ring-[#29483D]/30"
          : "border-[#E9EDE8]"
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-lg font-semibold text-[#29483D]">
              {booking.customer_name}
            </h2>

            <span
              className={`rounded-full px-3 py-1 text-xs font-medium ${STATUS_STYLES[booking.status]}`}
            >
              {booking.status}
            </span>

            {booking.whatsapp_sent && (
              <span className="inline-flex items-center gap-1 text-xs text-[#89938C]">
                <MessageCircle className="size-3" />
                WhatsApp sent
              </span>
            )}
          </div>

          <p className="mt-1 text-sm text-[#89938C]">
            Ref{" "}
            <span className="font-medium text-[#29483D]">
              {booking.reference}
            </span>
            {" · "}
            {booking.phone}
          </p>
        </div>

        <div className="text-right">
          <p className="text-sm font-semibold text-[#29483D]">
            {pkr(booking.amount_due)} paid
          </p>
          <p className="text-xs text-[#89938C]">
            of {pkr(booking.total_amount)} total
          </p>
        </div>
      </div>

      <dl className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
        <div className="flex items-center gap-2">
          <CalendarDays className="size-4 text-[#9A8B70]" />
          <span>{booking.booking_date}</span>
        </div>

        <div className="flex items-center gap-2">
          <Clock className="size-4 text-[#9A8B70]" />
          <span>{booking.slot || "Flexible"}</span>
        </div>

        <div className="text-[#68766D]">
          Service: {booking.service_name}
        </div>

        <div className="text-[#68766D]">
          {booking.method_name} · {booking.plan}
          {booking.transaction_id
            ? ` · TID ${booking.transaction_id}`
            : ""}
        </div>
      </dl>

      <div className="mt-5 flex flex-wrap gap-2 border-t border-[#EEF0EC] pt-4">
        <a
          href={waLink(message, booking.phone)}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => onUpdate({ whatsappSent: true })}
          className="inline-flex min-h-10 items-center gap-2 rounded-full bg-[#25D366] px-4 text-sm font-medium text-white hover:bg-[#1EBA59]"
        >
          <MessageCircle className="size-4" />
          WhatsApp customer
        </a>

        {booking.status !== "confirmed" && (
          <button
            type="button"
            disabled={busy}
            onClick={() => onUpdate({ status: "confirmed" })}
            className="inline-flex min-h-10 items-center gap-2 rounded-full border border-[#D5E7D9] px-4 text-sm font-medium text-[#267447] hover:bg-[#EFF8F1] disabled:opacity-60"
          >
            <CheckCircle2 className="size-4" />
            Mark confirmed
          </button>
        )}

        {booking.status !== "pending" && (
          <button
            type="button"
            disabled={busy}
            onClick={() => onUpdate({ status: "pending" })}
            className="inline-flex min-h-10 items-center gap-2 rounded-full border border-[#E4E9E3] px-4 text-sm font-medium hover:bg-[#F5F7F4] disabled:opacity-60"
          >
            <Clock className="size-4" />
            Mark pending
          </button>
        )}

        {booking.status !== "cancelled" && (
          <button
            type="button"
            disabled={busy}
            onClick={() => onUpdate({ status: "cancelled" })}
            className="inline-flex min-h-10 items-center gap-2 rounded-full border border-red-100 px-4 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-60"
          >
            <XCircle className="size-4" />
            Cancel
          </button>
        )}

        {busy && (
          <span className="inline-flex items-center gap-2 text-xs text-[#89938C]">
            <Loader2 className="size-4 animate-spin" />
            Updating...
          </span>
        )}
      </div>
    </article>
  );
}
