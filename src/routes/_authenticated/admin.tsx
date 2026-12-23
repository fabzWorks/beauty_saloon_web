import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ServicesSection } from "@/features/admin/components/ServicesSection";
import { MonthlyAnalyticsSection } from "@/features/admin/components/MonthlyAnalyticsSection";
import { ExpensesSection } from "@/features/admin/components/ExpensesSection";
import { BranchesSection } from "@/features/admin/components/BranchesSection";
import { CustomersSection } from "@/features/admin/components/CustomersSection";
import { BridalPackagesSection } from "@/features/admin/components/BridalPackagesSection";
import { SettingsSection } from "@/features/admin/components/SettingsSection";
import { StaffSection } from "@/features/admin/components/StaffSection";
import { GallerySection } from "@/features/admin/components/GallerySection";
import { NotificationsSection } from "@/features/admin/components/NotificationsSection";
import { DashboardSection } from "@/features/admin/components/DashboardSection";
import { BookingsSection } from "@/features/admin/components/BookingsSection";
import { RetailSection } from "@/features/admin/components/RetailSection";
import { LoyaltySection } from "@/features/admin/components/LoyaltySection";
import { OffersSection } from "@/features/admin/components/OffersSection";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import type { User } from "@supabase/supabase-js";
import {
  Wallet,
  CalendarDays,
  LogOut,
  LayoutDashboard,
  Scissors,
  Gem,
  MapPin,
  Users,
  UserRoundCheck,
  Settings,
  Menu,
  X,
  ChevronRight,
  TrendingUp,
  Bell,
  ExternalLink,
  Images,
  ShoppingBag,
  Gift,
  Tag,
} from "lucide-react";

import { supabase } from "@/infrastructure/supabase/client";
import {
  getActiveTenantSlug,
  getSalonWebsiteUrl,
  setActiveTenantSlug,
} from "@/infrastructure/api/client";
import { fetchMySalons } from "@/features/salon/api/tenants";
import { getIsAdmin, listBookings, updateBooking } from "@/features/booking/api/bookings.functions";
import type { BookingStatus } from "@/features/booking/api/bookings.functions";
import { bookingsToCsv, downloadCsv } from "@/features/admin/model/csv";
import {
  DEFAULT_TEMPLATES,
  loadTemplates,
  saveTemplates,
} from "@/features/admin/model/wa-templates";
import { NotificationsBell } from "@/features/site/components/NotificationsBell";
import type { AppNotification } from "@/features/admin/model/notifications";
import { SalonLoader } from "@/shared/components/SalonLoader";
import { ThemeToggle } from "@/features/site/components/ThemeToggle";
import { getPublicSalonSettings } from "@/features/salon/api/public-settings.functions";
import { SALON } from "@/features/salon/model/config";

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
    <div role="alert" className="mx-auto max-w-2xl px-4 py-20 text-center text-sm text-destructive">
      {error.message}
    </div>
  ),
  notFoundComponent: () => <div className="px-4 py-20 text-center">Not found.</div>,
});

type AdminSection =
  | "dashboard"
  | "bookings"
  | "services"
  | "bridal-events"
  | "branches"
  | "customers"
  | "staff"
  | "gallery"
  | "expenses"
  | "monthly-analytics"
  | "settings"
  | "retail"
  | "notifications"
  | "loyalty"
  | "offers";

type BookingUpdateVariables = {
  id: string;
  status?: BookingStatus;
  whatsappSent?: boolean;
  cancellationReason?: string;
  refundReference?: string;
  paymentStatus?: "verified";
  proofImageUrl?: string;
};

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
  { id: "staff", label: "Staff", icon: UserRoundCheck },
  { id: "retail", label: "Retail Stock", icon: ShoppingBag },
  { id: "offers", label: "Offers & Deals", icon: Tag },
  { id: "loyalty", label: "Loyalty Gifts", icon: Gift },
  { id: "gallery", label: "Portfolio Gallery", icon: Images },
  { id: "settings", label: "Settings", icon: Settings },
];

function AdminPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const tenantSlug = getActiveTenantSlug();

  const fetchIsAdmin = useServerFn(getIsAdmin);
  const fetchBookings = useServerFn(listBookings);
  const saveBooking = useServerFn(updateBooking);
  const fetchSalonSettings = useServerFn(getPublicSalonSettings);

  const [section, setSection] = useState<AdminSection>("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | BookingStatus>("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const [selectedBookingId, setSelectedBookingId] = useState<string | null>(null);

  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);

  const [customerOpenKey, setCustomerOpenKey] = useState(0);

  const [showTemplates, setShowTemplates] = useState(false);
  const [templates, setTemplates] = useState<Record<BookingStatus, string>>(DEFAULT_TEMPLATES);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [accountName, setAccountName] = useState("Administrator");
  const [accountEmail, setAccountEmail] = useState("");

  useEffect(() => {
    function updateAccount(user: User | null) {
      const metadataName = [
        user?.user_metadata["full_name"],
        user?.user_metadata["name"],
        user?.user_metadata["display_name"],
      ].find((value): value is string => typeof value === "string");
      const email = user?.email ?? "";
      const fullName = metadataName?.trim();
      const fallbackName = email.split("@")[0]?.replace(/[._-]+/g, " ");
      const firstName = (fullName || fallbackName || "Administrator")
        .split(/\s+/)[0]!
        .replace(/^\p{L}/u, (letter) => letter.toLocaleUpperCase());

      setAccountName(firstName);
      setAccountEmail(email);
    }

    let active = true;
    void supabase.auth.getUser().then(({ data }) => {
      if (active) updateAccount(data.user);
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      updateAccount(session?.user ?? null);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    setTemplates(loadTemplates());
  }, []);

  const adminQuery = useQuery({
    queryKey: ["is-admin", tenantSlug],
    queryFn: () => fetchIsAdmin({ data: { tenantSlug } }),
  });

  const salonSettingsQuery = useQuery({
    queryKey: ["public-salon-settings", tenantSlug],
    queryFn: () => fetchSalonSettings({ data: { tenantSlug } }),
    staleTime: 60_000,
  });
  const workspacesQuery = useQuery({
    queryKey: ["my-salon-workspaces"],
    queryFn: fetchMySalons,
    staleTime: 60_000,
  });

  useEffect(() => {
    const ownedWorkspaces = workspacesQuery.data?.filter(
      (workspace) =>
        workspace.status === "active" && (workspace.role === "owner" || workspace.role === "admin"),
    );
    if (!ownedWorkspaces?.length) return;
    if (ownedWorkspaces.some((workspace) => workspace.tenant.slug === tenantSlug)) return;
    setActiveTenantSlug(ownedWorkspaces[0]!.tenant.slug);
    window.location.reload();
  }, [tenantSlug, workspacesQuery.data]);

  const salonName = salonSettingsQuery.data?.name ?? SALON.name;

  const isAdmin = adminQuery.data?.isAdmin ?? false;

  const bookingsQuery = useQuery({
    queryKey: ["bookings", tenantSlug],
    queryFn: () => fetchBookings({ data: { tenantSlug } }),
    enabled: isAdmin,
  });

  const mutation = useMutation<
    Awaited<ReturnType<typeof updateBooking>>,
    Error,
    BookingUpdateVariables
  >({
    mutationFn: (vars) => saveBooking({ data: { ...vars, tenantSlug } }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bookings", tenantSlug] });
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

      return [b.reference, b.customer_name, b.phone, b.service_name].some((v) =>
        String(v).toLowerCase().includes(q),
      );
    });
  }, [bookings, query, filter, from, to]);

  const counts = useMemo(
    () => ({
      all: bookings.length,
      pending: bookings.filter((b) => b.status === "pending").length,
      confirmed: bookings.filter((b) => b.status === "confirmed").length,
      cancelled: bookings.filter((b) => b.status === "cancelled").length,
      completed: bookings.filter((b) => b.status === "completed").length,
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
    return <SalonLoader variant="screen" message="Opening your admin dashboard" />;
  }

  if (!isAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F8F6] px-4">
        <section className="w-full max-w-md rounded-2xl border border-border bg-card p-8 text-center shadow-sm">
          <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-destructive/10">
            <LogOut className="size-7 text-destructive" />
          </div>

          <h1 className="mt-5 text-2xl font-semibold">Admin access required</h1>

          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            Your account is signed in but has no admin role yet. Ask the salon owner to grant admin
            access to this account.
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
        <div className="flex h-16 items-center justify-between gap-2 px-2.5 sm:h-[72px] sm:px-4 md:px-7">
          <div className="flex min-w-0 items-center gap-1.5 sm:gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="shrink-0 rounded-lg p-1.5 hover:bg-white/10 sm:p-2 lg:hidden"
              aria-label="Toggle sidebar"
            >
              {sidebarOpen ? <X className="size-5" /> : <Menu className="size-5" />}
            </button>
            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#D7C5A2] text-[#203C32] sm:size-10">
              <Scissors className="size-5" />
            </div>
            <div className="min-w-0 max-w-[100px] sm:max-w-none">
              <h1 className="truncate font-serif text-[13px] font-semibold tracking-wide sm:text-lg">
                {salonName.toLocaleUpperCase()}
              </h1>
              <p className="truncate text-[8px] tracking-[0.16em] text-[#D7C5A2] sm:text-[10px] sm:tracking-[0.22em]">
                ADMIN PANEL
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1 sm:gap-3 md:gap-5">
            {(workspacesQuery.data?.length ?? 0) > 1 && (
              <label className="sr-only" htmlFor="active-salon">
                Active salon
              </label>
            )}
            {(workspacesQuery.data?.length ?? 0) > 1 && (
              <select
                id="active-salon"
                aria-label="Switch salon workspace"
                value={tenantSlug}
                onChange={(event) => {
                  setActiveTenantSlug(event.target.value);
                  window.location.reload();
                }}
                className="w-[76px] max-w-[76px] truncate rounded-lg border border-white/20 bg-[#29483D] px-1 py-2 text-[10px] text-white sm:w-auto sm:max-w-56 sm:px-2 sm:text-sm"
              >
                {workspacesQuery.data.map((workspace) => (
                  <option
                    key={workspace.tenant.id}
                    value={workspace.tenant.slug}
                    className="text-[#26352F]"
                  >
                    {workspace.tenant.name}
                  </option>
                ))}
              </select>
            )}
            <div className="hidden items-center gap-2 sm:flex">
              <div className="flex size-9 items-center justify-center rounded-full bg-white/10">
                <Users className="size-4" />
              </div>
              <div>
                <p className="text-sm font-medium">Welcome, {accountName}</p>
                <p className="text-[11px] text-white/60">{accountEmail || "Signed-in account"}</p>
              </div>
            </div>
            <div className="flex items-center gap-0.5 sm:gap-2">
              <ThemeToggle className="size-9 sm:size-11" />
              <div className="rounded-full bg-white/10 p-1 sm:p-2">
                <NotificationsBell onOpenNotification={handleOpenNotification} />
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
                className="rounded-full p-1.5 hover:bg-white/10 sm:hidden"
                aria-label="Logout"
              >
                <LogOut className="size-5" />
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="flex min-h-[calc(100vh-64px)] sm:min-h-[calc(100vh-72px)]">
        {sidebarOpen && (
          <button
            type="button"
            aria-label="Close sidebar"
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 z-30 bg-black/40 lg:hidden"
          />
        )}
        <aside
          className={`fixed bottom-0 left-0 top-16 z-30 flex w-[min(260px,86vw)] flex-col border-r border-[#E8EBE6] bg-white transition-transform duration-200 lg:sticky lg:top-[72px] lg:h-[calc(100vh-72px)] lg:translate-x-0 ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}`}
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
                  className={`flex min-h-12 w-full items-center gap-3 rounded-xl px-4 text-left text-sm font-medium transition ${active ? "bg-[#E9EFEA] text-[#29483D]" : "text-[#65716A] hover:bg-[#F5F7F4] hover:text-[#29483D]"}`}
                >
                  <Icon className="size-[19px]" />
                  <span>{item.label}</span>
                  {item.id === "bookings" && counts.pending > 0 && (
                    <span className="ml-auto rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                      {counts.pending}
                    </span>
                  )}
                  {active && <ChevronRight className="ml-auto size-4" />}
                </button>
              );
            })}
          </nav>
          <div className="border-t border-[#EEF0EC] p-4">
            <div className="mb-3 rounded-xl bg-[#F5F7F4] p-3">
              <p className="text-xs font-medium text-[#29483D]">{salonName}</p>
              <p className="mt-1 text-[11px] text-[#87918A]">Management Dashboard</p>
              <a
                href={getSalonWebsiteUrl(tenantSlug)}
                target="_blank"
                rel="noreferrer"
                className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-[#29483D] underline underline-offset-2"
              >
                View salon website <ExternalLink className="size-3.5" />
              </a>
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

        <main className="min-w-0 flex-1 overflow-x-hidden px-3 py-5 sm:px-4 sm:py-7 md:px-7 md:py-9 lg:px-10">
          {section === "dashboard" && (
            <DashboardSection
              salonName={salonName}
              counts={counts}
              bookings={bookings}
              loading={bookingsQuery.isLoading}
              userName={accountName}
              userEmail={accountEmail}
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
            <CustomersSection key={customerOpenKey} initialCustomerId={selectedCustomerId} />
          )}

          {section === "staff" && <StaffSection />}

          {section === "retail" && <RetailSection />}

          {section === "loyalty" && <LoyaltySection />}
          {section === "offers" && <OffersSection />}

          {section === "gallery" && <GallerySection />}

          {section === "notifications" && (
            <NotificationsSection onOpenNotification={handleOpenNotification} />
          )}

          {section === "monthly-analytics" && (
            <MonthlyAnalyticsSection bookings={bookings} loading={bookingsQuery.isLoading} />
          )}

          {section === "settings" && <SettingsSection />}
        </main>
      </div>
    </div>
  );
}
