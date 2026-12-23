import { useMemo } from "react";
import {
  CalendarDays,
  Clock,
  Wallet,
  TrendingUp,
  TrendingDown,
  AlertCircle,
  Scissors,
  MapPin,
  Users,
  ArrowUpRight,
  ArrowDownRight,
} from "lucide-react";
import type { BookingRow } from "@/features/booking/api/bookings.functions";
import { pkr } from "@/features/booking/model/payments";
import { SalonLoader } from "@/shared/components/SalonLoader";

type Props = {
  bookings: BookingRow[];
  loading: boolean;
  onOpenBookings: () => void;
  onOpenPending: () => void;
};

function localDateString(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function startOfWeek(date: Date) {
  const result = new Date(date);
  result.setHours(0, 0, 0, 0);
  const day = result.getDay();
  result.setDate(result.getDate() - (day === 0 ? 6 : day - 1));
  return result;
}

function sumReceived(items: BookingRow[]) {
  return items
    .filter((booking) => booking.status !== "cancelled")
    .reduce((total, booking) => total + Number(booking.amount_due || 0), 0);
}

function percentageChange(current: number, previous: number) {
  if (previous === 0) return current > 0 ? 100 : 0;
  return Math.round(((current - previous) / previous) * 100);
}

function ChangeLabel({ current, previous }: { current: number; previous: number }) {
  const change = percentageChange(current, previous);
  const positive = change >= 0;
  const Icon = positive ? ArrowUpRight : ArrowDownRight;

  return (
    <span
      className={`inline-flex items-center gap-1 text-xs font-semibold ${
        positive ? "text-emerald-700" : "text-red-600"
      }`}
    >
      <Icon className="size-3.5" />
      {Math.abs(change)}% vs previous period
    </span>
  );
}

export function DashboardInsights({ bookings, loading, onOpenBookings, onOpenPending }: Props) {
  const analytics = useMemo(() => {
    const today = new Date();
    const todayKey = localDateString(today);

    const weekStart = startOfWeek(today);
    const previousWeekStart = new Date(weekStart);
    previousWeekStart.setDate(previousWeekStart.getDate() - 7);

    const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
    const previousMonthStart = new Date(today.getFullYear(), today.getMonth() - 1, 1);
    const previousMonthEnd = new Date(today.getFullYear(), today.getMonth(), 0);

    const currentWeek = bookings.filter((b) => {
      const date = new Date(`${b.booking_date}T00:00:00`);
      return date >= weekStart && date <= today;
    });

    const previousWeek = bookings.filter((b) => {
      const date = new Date(`${b.booking_date}T00:00:00`);
      return date >= previousWeekStart && date < weekStart;
    });

    const currentMonth = bookings.filter((b) => {
      const date = new Date(`${b.booking_date}T00:00:00`);
      return date >= monthStart && date <= today;
    });

    const previousMonth = bookings.filter((b) => {
      const date = new Date(`${b.booking_date}T00:00:00`);
      return date >= previousMonthStart && date <= previousMonthEnd;
    });

    const todayBookings = bookings
      .filter(
        (b) => b.booking_date === todayKey && (b.status === "pending" || b.status === "confirmed"),
      )
      .sort((a, b) => (a.slot || "").localeCompare(b.slot || ""));

    const pending = bookings.filter((b) => b.status === "pending" && b.booking_date >= todayKey);

    const serviceMap = new Map<string, { name: string; count: number; revenue: number }>();

    const branchMap = new Map<string, { name: string; count: number; revenue: number }>();

    for (const booking of bookings) {
      if (booking.status === "cancelled") continue;

      const serviceName = booking.service_name || "Other Services";
      const service = serviceMap.get(serviceName) || {
        name: serviceName,
        count: 0,
        revenue: 0,
      };
      service.count += 1;
      service.revenue += Number(booking.amount_due || 0);
      serviceMap.set(serviceName, service);

      const branchName = booking.branch_name || "Branch not specified";
      const branch = branchMap.get(branchName) || {
        name: branchName,
        count: 0,
        revenue: 0,
      };
      branch.count += 1;
      branch.revenue += Number(booking.amount_due || 0);
      branchMap.set(branchName, branch);
    }

    const topServices = [...serviceMap.values()].sort((a, b) => b.count - a.count).slice(0, 5);

    const topBranches = [...branchMap.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 5);

    const recentCustomers = [...bookings]
      .sort((a, b) => {
        const dateA = new Date(a.created_at || a.booking_date).getTime();
        const dateB = new Date(b.created_at || b.booking_date).getTime();
        return dateB - dateA;
      })
      .slice(0, 6);

    return {
      todayBookings,
      todayRevenue: sumReceived(todayBookings),
      todayBookingValue: todayBookings
        .filter((b) => b.status !== "cancelled")
        .reduce((total, b) => total + Number(b.total_amount || 0), 0),
      pending,
      currentWeekRevenue: sumReceived(currentWeek),
      previousWeekRevenue: sumReceived(previousWeek),
      currentMonthRevenue: sumReceived(currentMonth),
      previousMonthRevenue: sumReceived(previousMonth),
      topServices,
      topBranches,
      recentCustomers,
    };
  }, [bookings]);

  const maxServiceCount = Math.max(1, ...analytics.topServices.map((item) => item.count));

  const maxBranchRevenue = Math.max(1, ...analytics.topBranches.map((item) => item.revenue));

  const statCard = "rounded-2xl border border-[#E9EDE8] bg-white p-5 shadow-sm";

  return (
    <div className="mt-8 space-y-7">
      {/* TODAY */}
      <section>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9A8B70]">
              Daily Performance
            </p>
            <h2 className="mt-1 text-xl font-semibold text-[#29483D]">Today's Overview</h2>
          </div>
          <p className="text-xs text-[#89938C]">
            {new Date().toLocaleDateString("en-PK", {
              weekday: "long",
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <div className={statCard}>
            <div className="flex items-center justify-between">
              <span className="text-sm text-[#89938C]">Today's Appointments</span>
              <span className="rounded-xl bg-blue-50 p-3 text-blue-700">
                <CalendarDays className="size-5" />
              </span>
            </div>
            <p className="mt-4 text-3xl font-semibold text-[#29483D]">
              {loading ? "—" : analytics.todayBookings.length}
            </p>
            <p className="mt-1 text-xs text-[#89938C]">All appointment requests for today</p>
          </div>

          <div className={statCard}>
            <div className="flex items-center justify-between">
              <span className="text-sm text-[#89938C]">Today's Received</span>
              <span className="rounded-xl bg-emerald-50 p-3 text-emerald-700">
                <Wallet className="size-5" />
              </span>
            </div>
            <p className="mt-4 text-2xl font-semibold text-[#29483D]">
              {loading ? "—" : pkr(analytics.todayRevenue)}
            </p>
            <p className="mt-1 text-xs text-[#89938C]">
              Payments recorded against today's bookings
            </p>
          </div>

          <div className={statCard}>
            <div className="flex items-center justify-between">
              <span className="text-sm text-[#89938C]">Today's Booking Value</span>
              <span className="rounded-xl bg-amber-50 p-3 text-amber-700">
                <TrendingUp className="size-5" />
              </span>
            </div>
            <p className="mt-4 text-2xl font-semibold text-[#29483D]">
              {loading ? "—" : pkr(analytics.todayBookingValue)}
            </p>
            <p className="mt-1 text-xs text-[#89938C]">Excludes cancelled appointments</p>
          </div>
        </div>
      </section>

      {/* REVENUE COMPARISON */}
      <section>
        <div className="mb-4">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9A8B70]">
            Financial Performance
          </p>
          <h2 className="mt-1 text-xl font-semibold text-[#29483D]">Revenue Comparison</h2>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <div className={statCard}>
            <div className="flex items-center gap-2 text-sm font-semibold text-[#29483D]">
              <CalendarDays className="size-4 text-[#9A8B70]" />
              This Week
            </div>
            <p className="mt-4 text-2xl font-semibold text-[#29483D]">
              {loading ? "—" : pkr(analytics.currentWeekRevenue)}
            </p>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-[#89938C]">Compared with last week</span>
              {!loading && (
                <ChangeLabel
                  current={analytics.currentWeekRevenue}
                  previous={analytics.previousWeekRevenue}
                />
              )}
            </div>
          </div>

          <div className={statCard}>
            <div className="flex items-center gap-2 text-sm font-semibold text-[#29483D]">
              <TrendingUp className="size-4 text-[#9A8B70]" />
              This Month
            </div>
            <p className="mt-4 text-2xl font-semibold text-[#29483D]">
              {loading ? "—" : pkr(analytics.currentMonthRevenue)}
            </p>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-[#89938C]">Compared with last month</span>
              {!loading && (
                <ChangeLabel
                  current={analytics.currentMonthRevenue}
                  previous={analytics.previousMonthRevenue}
                />
              )}
            </div>
          </div>
        </div>
        <p className="mt-2 text-xs text-[#89938C]">
          Revenue is calculated from amount received (amount_due), excluding cancelled bookings.
        </p>
      </section>

      {/* PENDING ALERTS */}
      <section className="overflow-hidden rounded-2xl border border-amber-200 bg-amber-50">
        <div className="flex flex-wrap items-center justify-between gap-3 p-5">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-white p-3 text-amber-700">
              <AlertCircle className="size-5" />
            </div>
            <div>
              <h2 className="font-semibold text-amber-900">Pending Booking Alerts</h2>
              <p className="mt-1 text-xs text-amber-800">
                {loading ? (
                  <>
                    <SalonLoader
                      variant="inline"
                      message="Loading pending bookings"
                      className="mr-1 align-middle"
                    />
                    Loading pending bookings...
                  </>
                ) : (
                  `${analytics.pending.length} bookings need your attention`
                )}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenPending}
            className="inline-flex min-h-10 items-center gap-2 rounded-full bg-[#29483D] px-4 text-sm font-medium text-white transition hover:bg-[#203C32]"
          >
            Review pending
            <ArrowUpRight className="size-4" />
          </button>
        </div>

        {!loading && analytics.pending.length > 0 && (
          <div className="border-t border-amber-200 bg-white/70">
            {analytics.pending.slice(0, 3).map((booking) => (
              <div
                key={booking.id}
                className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-100 px-5 py-3 last:border-0"
              >
                <div>
                  <p className="text-sm font-medium text-[#29483D]">{booking.customer_name}</p>
                  <p className="mt-1 text-xs text-[#89938C]">
                    {booking.service_name} · {booking.booking_date}
                  </p>
                </div>
                <span className="text-xs font-semibold text-amber-800">{booking.reference}</span>
              </div>
            ))}
          </div>
        )}

        {!loading && analytics.pending.length === 0 && (
          <p className="border-t border-amber-200 px-5 py-4 text-sm text-amber-800">
            Great! There are no pending bookings.
          </p>
        )}
      </section>

      {/* TODAY'S APPOINTMENTS */}
      <section className={statCard}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-[#29483D]">Today's Appointments</h2>
            <p className="mt-1 text-xs text-[#89938C]">Today's customer schedule</p>
          </div>
          <button
            type="button"
            onClick={onOpenBookings}
            className="text-sm font-medium text-[#29483D] hover:underline"
          >
            All bookings
          </button>
        </div>

        {loading ? (
          <p className="py-6 text-center text-sm text-[#89938C]">
            <SalonLoader
              variant="inline"
              message="Loading appointments"
              className="mr-2 align-middle"
            />
            Loading appointments...
          </p>
        ) : analytics.todayBookings.length === 0 ? (
          <p className="py-8 text-center text-sm text-[#89938C]">
            No appointments scheduled for today.
          </p>
        ) : (
          <div className="divide-y divide-[#EEF0EC]">
            {analytics.todayBookings.map((booking) => (
              <div
                key={booking.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3"
              >
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-[#F1F4F0] p-3 text-[#29483D]">
                    <Clock className="size-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#29483D]">{booking.customer_name}</p>
                    <p className="mt-1 text-xs text-[#89938C]">
                      {booking.service_name} · {booking.slot || "Flexible"}
                    </p>
                  </div>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-medium ${
                    booking.status === "confirmed"
                      ? "bg-emerald-50 text-emerald-700"
                      : booking.status === "pending"
                        ? "bg-amber-50 text-amber-700"
                        : "bg-red-50 text-red-600"
                  }`}
                >
                  {booking.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* TOP SERVICES AND BRANCHES */}
      <div className="grid gap-5 xl:grid-cols-2">
        <section className={statCard}>
          <div className="mb-5 flex items-center gap-3">
            <div className="rounded-xl bg-[#EAF0EB] p-3 text-[#29483D]">
              <Scissors className="size-5" />
            </div>
            <div>
              <h2 className="font-semibold text-[#29483D]">Top Performing Services</h2>
              <p className="mt-1 text-xs text-[#89938C]">Ranked by non-cancelled bookings</p>
            </div>
          </div>

          {loading ? (
            <p className="py-6 text-center text-sm text-[#89938C]">
              <SalonLoader
                variant="inline"
                message="Loading services"
                className="mr-2 align-middle"
              />
              Loading services...
            </p>
          ) : analytics.topServices.length === 0 ? (
            <p className="py-6 text-center text-sm text-[#89938C]">No service data available.</p>
          ) : (
            <div className="space-y-5">
              {analytics.topServices.map((service, index) => (
                <div key={service.name}>
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-[#F1F4F0] text-xs font-semibold text-[#29483D]">
                        {index + 1}
                      </span>
                      <span className="truncate text-sm font-medium text-[#29483D]">
                        {service.name}
                      </span>
                    </div>
                    <span className="shrink-0 text-xs text-[#89938C]">
                      {service.count} bookings
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-[#EEF1ED]">
                    <div
                      className="h-full rounded-full bg-[#78917F] transition-all duration-700"
                      style={{ width: `${(service.count / maxServiceCount) * 100}%` }}
                    />
                  </div>
                  <p className="mt-1 text-right text-xs text-[#89938C]">{pkr(service.revenue)}</p>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className={statCard}>
          <div className="mb-5 flex items-center gap-3">
            <div className="rounded-xl bg-[#F5F0E7] p-3 text-[#9A8B70]">
              <MapPin className="size-5" />
            </div>
            <div>
              <h2 className="font-semibold text-[#29483D]">Best Performing Branches</h2>
              <p className="mt-1 text-xs text-[#89938C]">Ranked by received revenue</p>
            </div>
          </div>

          {loading ? (
            <p className="py-6 text-center text-sm text-[#89938C]">
              <SalonLoader
                variant="inline"
                message="Loading branches"
                className="mr-2 align-middle"
              />
              Loading branches...
            </p>
          ) : analytics.topBranches.length === 0 ? (
            <p className="py-6 text-center text-sm text-[#89938C]">No branch data available.</p>
          ) : (
            <div className="space-y-5">
              {analytics.topBranches.map((branch, index) => (
                <div key={branch.name}>
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-[#F5F0E7] text-xs font-semibold text-[#9A8B70]">
                        {index + 1}
                      </span>
                      <span className="truncate text-sm font-medium text-[#29483D]">
                        {branch.name}
                      </span>
                    </div>
                    <span className="shrink-0 text-xs text-[#89938C]">{branch.count} bookings</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-[#EEF1ED]">
                    <div
                      className="h-full rounded-full bg-[#C4AD82] transition-all duration-700"
                      style={{ width: `${(branch.revenue / maxBranchRevenue) * 100}%` }}
                    />
                  </div>
                  <p className="mt-1 text-right text-xs text-[#89938C]">{pkr(branch.revenue)}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* RECENT CUSTOMER ACTIVITY */}
      <section className={statCard}>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-blue-50 p-3 text-blue-700">
              <Users className="size-5" />
            </div>
            <div>
              <h2 className="font-semibold text-[#29483D]">Recent Customer Activity</h2>
              <p className="mt-1 text-xs text-[#89938C]">Latest booking activity from customers</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenBookings}
            className="text-sm font-medium text-[#29483D] hover:underline"
          >
            View all
          </button>
        </div>

        {loading ? (
          <p className="py-6 text-center text-sm text-[#89938C]">
            <SalonLoader
              variant="inline"
              message="Loading customer activity"
              className="mr-2 align-middle"
            />
            Loading activity...
          </p>
        ) : analytics.recentCustomers.length === 0 ? (
          <p className="py-6 text-center text-sm text-[#89938C]">No customer activity yet.</p>
        ) : (
          <div className="divide-y divide-[#EEF0EC]">
            {analytics.recentCustomers.map((booking) => (
              <div
                key={booking.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3"
              >
                <div>
                  <p className="text-sm font-semibold text-[#29483D]">{booking.customer_name}</p>
                  <p className="mt-1 text-xs text-[#89938C]">
                    {booking.phone} · {booking.service_name}
                  </p>
                  <p className="mt-1 text-[11px] text-[#A0AAA2]">
                    {booking.created_at
                      ? new Date(booking.created_at).toLocaleString("en-PK")
                      : booking.booking_date}
                  </p>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-medium ${
                    booking.status === "confirmed"
                      ? "bg-emerald-50 text-emerald-700"
                      : booking.status === "pending"
                        ? "bg-amber-50 text-amber-700"
                        : "bg-red-50 text-red-600"
                  }`}
                >
                  {booking.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
