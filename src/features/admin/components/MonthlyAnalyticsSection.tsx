
import { useMemo, useState } from "react";
import {
  CalendarDays,
  Users,
  UserPlus,
  Repeat2,
  Wallet,
  TrendingUp,
  Clock,
  CheckCircle2,
  XCircle,
  MapPin,
  Scissors,
  Loader2,
  BarChart3,
} from "lucide-react";

import type { BookingRow } from "@/features/booking/api/bookings.functions";
import { pkr } from "@/features/booking/model/payments";

type Props = {
  bookings: BookingRow[];
  loading: boolean;
};

type MonthlyBooking = BookingRow;

const money = (amount: number) => pkr(amount);

const normalizePhone = (phone: string) =>
  phone.replace(/\D/g, "");

const getMonthName = (month: string) =>
  new Date(`${month}-01T00:00:00`).toLocaleDateString("en-PK", {
    month: "long",
    year: "numeric",
  });

export function MonthlyAnalyticsSection({
  bookings,
  loading,
}: Props) {
  const [selectedMonth, setSelectedMonth] = useState(
    new Date().toISOString().slice(0, 7),
  );

  const report = useMemo(() => {
    const monthlyBookings: MonthlyBooking[] = bookings.filter(
      (booking) => booking.booking_date?.slice(0, 7) === selectedMonth,
    );

    const firstBookingByClient = new Map<string, string>();

    for (const booking of bookings) {
      const phone = normalizePhone(booking.phone);
      if (!phone) continue;

      const existing = firstBookingByClient.get(phone);

      if (
        !existing ||
        booking.booking_date < existing
      ) {
        firstBookingByClient.set(phone, booking.booking_date);
      }
    }

    const clients = new Set(
      monthlyBookings
        .map((booking) => normalizePhone(booking.phone))
        .filter(Boolean),
    );

    let newClients = 0;

    for (const phone of clients) {
      const firstDate = firstBookingByClient.get(phone);

      if (firstDate?.slice(0, 7) === selectedMonth) {
        newClients++;
      }
    }

    const totalBookings = monthlyBookings.length;

    const pending = monthlyBookings.filter(
      (booking) => booking.status === "pending",
    ).length;

    const confirmed = monthlyBookings.filter(
      (booking) => booking.status === "confirmed",
    ).length;

    const cancelled = monthlyBookings.filter(
      (booking) => booking.status === "cancelled",
    ).length;

    const received = monthlyBookings.reduce(
      (sum, booking) => sum + Number(booking.amount_due || 0),
      0,
    );

    const totalAmount = monthlyBookings.reduce(
      (sum, booking) => sum + Number(booking.total_amount || 0),
      0,
    );

    const outstanding = monthlyBookings.reduce(
      (sum, booking) =>
        sum +
        Math.max(
          0,
          Number(booking.total_amount || 0) -
            Number(booking.amount_due || 0),
        ),
      0,
    );

    const daysInMonth = new Date(
      Number(selectedMonth.slice(0, 4)),
      Number(selectedMonth.slice(5, 7)),
      0,
    ).getDate();

    const dailyBookings = Array.from(
      { length: daysInMonth },
      (_, index) => {
        const day = String(index + 1).padStart(2, "0");
        const date = `${selectedMonth}-${day}`;

        return {
          day: index + 1,
          count: monthlyBookings.filter(
            (booking) => booking.booking_date === date,
          ).length,
        };
      },
    );

    const branches = new Map<
      string,
      { bookings: number; clients: Set<string>; revenue: number }
    >();

    for (const booking of monthlyBookings) {
      const name = booking.branch_name || "Branch not specified";

      if (!branches.has(name)) {
        branches.set(name, {
          bookings: 0,
          clients: new Set(),
          revenue: 0,
        });
      }

      const branch = branches.get(name)!;
      branch.bookings++;
      branch.revenue += Number(booking.amount_due || 0);

      const phone = normalizePhone(booking.phone);
      if (phone) branch.clients.add(phone);
    }

    const branchStats = Array.from(branches.entries())
      .map(([name, data]) => ({
        name,
        bookings: data.bookings,
        clients: data.clients.size,
        revenue: data.revenue,
      }))
      .sort((a, b) => b.bookings - a.bookings);

    const services = new Map<
      string,
      { bookings: number; revenue: number }
    >();

    for (const booking of monthlyBookings) {
      const name = booking.service_name || "Other";

      if (!services.has(name)) {
        services.set(name, { bookings: 0, revenue: 0 });
      }

      const service = services.get(name)!;
      service.bookings++;
      service.revenue += Number(booking.amount_due || 0);
    }

    const serviceStats = Array.from(services.entries())
      .map(([name, data]) => ({
        name,
        bookings: data.bookings,
        revenue: data.revenue,
      }))
      .sort((a, b) => b.bookings - a.bookings);

    const maxDaily = Math.max(
      1,
      ...dailyBookings.map((item) => item.count),
    );

    const maxService = Math.max(
      1,
      ...serviceStats.map((item) => item.bookings),
    );

    return {
      monthlyBookings,
      totalBookings,
      totalClients: clients.size,
      newClients,
      returningClients: Math.max(0, clients.size - newClients),
      pending,
      confirmed,
      cancelled,
      received,
      totalAmount,
      outstanding,
      dailyBookings,
      maxDaily,
      branchStats,
      serviceStats,
      maxService,
    };
  }, [bookings, selectedMonth]);

  const stats = [
    {
      title: "Total Clients",
      value: report.totalClients,
      icon: Users,
      color: "bg-blue-50 text-blue-700",
    },
    {
      title: "New Clients",
      value: report.newClients,
      icon: UserPlus,
      color: "bg-purple-50 text-purple-700",
    },
    {
      title: "Returning Clients",
      value: report.returningClients,
      icon: Repeat2,
      color: "bg-emerald-50 text-emerald-700",
    },
    {
      title: "Total Bookings",
      value: report.totalBookings,
      icon: CalendarDays,
      color: "bg-amber-50 text-amber-700",
    },
  ];

  if (loading) {
    return (
      <div className="flex min-h-64 items-center justify-center">
        <Loader2 className="size-8 animate-spin text-[#29483D]" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1400px] space-y-7">
      {/* HEADER */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-[#9A8B70]">
            Business Performance
          </p>

          <h1 className="mt-1 text-3xl font-semibold text-[#29483D]">
            Monthly Analytics
          </h1>

          <p className="mt-2 text-sm text-[#89938C]">
            Complete monthly salon performance and client history.
          </p>
        </div>

        <label className="flex items-center gap-2 rounded-xl border border-[#E4E9E3] bg-white px-4 py-2">
          <CalendarDays className="size-4 text-[#29483D]" />

          <input
            type="month"
            value={selectedMonth}
            onChange={(event) => setSelectedMonth(event.target.value)}
            className="min-h-9 bg-transparent text-sm font-medium text-[#29483D] outline-none"
            aria-label="Select report month"
          />
        </label>
      </div>

      {/* SELECTED MONTH */}
      <div className="rounded-2xl bg-[#29483D] p-5 text-white shadow-sm md:p-6">
        <p className="text-sm text-white/70">
          Monthly Business Report
        </p>

        <h2 className="mt-1 text-2xl font-semibold">
          {getMonthName(selectedMonth)}
        </h2>

        <p className="mt-2 text-sm text-white/70">
          {report.totalBookings} bookings · {report.totalClients} unique clients
        </p>
      </div>

      {/* CLIENT AND BOOKING STATS */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              key={stat.title}
              className="rounded-2xl border border-[#E9EDE8] bg-white p-5 shadow-sm"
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
                {stat.title}
              </p>

              <p className="mt-1 text-3xl font-semibold text-[#29483D]">
                {stat.value}
              </p>
            </div>
          );
        })}
      </div>

      {/* FINANCIAL REPORT */}
      <section>
        <div className="mb-4">
          <h2 className="text-xl font-semibold text-[#29483D]">
            Financial Overview
          </h2>
          <p className="mt-1 text-sm text-[#89938C]">
            Monthly payments and outstanding balances.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <div className="rounded-2xl border border-[#E9EDE8] bg-white p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-emerald-50 p-3 text-emerald-700">
                <Wallet className="size-5" />
              </div>
              <p className="text-sm text-[#87918A]">
                Received Payments
              </p>
            </div>

            <p className="mt-5 text-2xl font-semibold text-[#29483D]">
              {money(report.received)}
            </p>
          </div>

          <div className="rounded-2xl border border-[#E9EDE8] bg-white p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-blue-50 p-3 text-blue-700">
                <TrendingUp className="size-5" />
              </div>
              <p className="text-sm text-[#87918A]">
                Total Booking Value
              </p>
            </div>

            <p className="mt-5 text-2xl font-semibold text-[#29483D]">
              {money(report.totalAmount)}
            </p>
          </div>

          <div className="rounded-2xl border border-[#E9EDE8] bg-white p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-amber-50 p-3 text-amber-700">
                <Clock className="size-5" />
              </div>
              <p className="text-sm text-[#87918A]">
                Outstanding Balance
              </p>
            </div>

            <p className="mt-5 text-2xl font-semibold text-[#29483D]">
              {money(report.outstanding)}
            </p>
          </div>
        </div>
      </section>

      {/* BOOKING STATUS */}
      <section className="rounded-2xl border border-[#E9EDE8] bg-white p-5 shadow-sm md:p-6">
        <h2 className="text-lg font-semibold text-[#29483D]">
          Booking Status
        </h2>

        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          <div className="flex items-center gap-3 rounded-xl bg-amber-50 p-4">
            <Clock className="size-6 text-amber-700" />
            <div>
              <p className="text-xs text-amber-800">Pending</p>
              <p className="text-2xl font-semibold text-amber-900">
                {report.pending}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl bg-emerald-50 p-4">
            <CheckCircle2 className="size-6 text-emerald-700" />
            <div>
              <p className="text-xs text-emerald-800">Confirmed</p>
              <p className="text-2xl font-semibold text-emerald-900">
                {report.confirmed}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl bg-red-50 p-4">
            <XCircle className="size-6 text-red-700" />
            <div>
              <p className="text-xs text-red-800">Cancelled</p>
              <p className="text-2xl font-semibold text-red-900">
                {report.cancelled}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* DAILY BOOKINGS CHART */}
      <section className="rounded-2xl border border-[#E9EDE8] bg-white p-5 shadow-sm md:p-6">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-[#EAF0EB] p-3 text-[#29483D]">
            <BarChart3 className="size-5" />
          </div>

          <div>
            <h2 className="text-lg font-semibold text-[#29483D]">
              Daily Bookings
            </h2>
            <p className="text-xs text-[#89938C]">
              Booking activity throughout the selected month.
            </p>
          </div>
        </div>

        {report.totalBookings === 0 ? (
          <p className="py-12 text-center text-sm text-[#89938C]">
            No bookings for this month.
          </p>
        ) : (
          <div className="mt-8 overflow-x-auto">
            <div className="flex min-w-[650px] items-end gap-1">
              {report.dailyBookings.map((item) => (
                <div
                  key={item.day}
                  className="flex min-w-0 flex-1 flex-col items-center gap-2"
                >
                  <span className="text-[10px] font-medium text-[#68766D]">
                    {item.count || ""}
                  </span>

                  <div className="flex h-36 w-full items-end justify-center rounded-t-md bg-[#F1F4F0]">
                    <div
                      title={`${item.day}: ${item.count} bookings`}
                      className="w-full rounded-t-md bg-[#29483D] transition-all"
                      style={{
                        height: `${Math.max(
                          item.count > 0 ? 5 : 0,
                          (item.count / report.maxDaily) * 100,
                        )}%`,
                      }}
                    />
                  </div>

                  <span className="text-[10px] text-[#89938C]">
                    {item.day}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* BRANCH PERFORMANCE */}
      <section className="rounded-2xl border border-[#E9EDE8] bg-white p-5 shadow-sm md:p-6">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-[#EAF0EB] p-3 text-[#29483D]">
            <MapPin className="size-5" />
          </div>

          <div>
            <h2 className="text-lg font-semibold text-[#29483D]">
              Branch Performance
            </h2>
            <p className="text-xs text-[#89938C]">
              Branch-wise bookings, clients and received payments.
            </p>
          </div>
        </div>

        {report.branchStats.length === 0 ? (
          <p className="py-10 text-center text-sm text-[#89938C]">
            No branch data available.
          </p>
        ) : (
          <div className="mt-5 space-y-4">
            {report.branchStats.map((branch) => (
              <div
                key={branch.name}
                className="rounded-xl border border-[#EEF0EC] p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="font-semibold text-[#29483D]">
                    {branch.name}
                  </h3>

                  <span className="text-sm font-semibold text-[#29483D]">
                    {money(branch.revenue)}
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap gap-5 text-xs text-[#89938C]">
                  <span>{branch.bookings} bookings</span>
                  <span>{branch.clients} clients</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* POPULAR SERVICES */}
      <section className="rounded-2xl border border-[#E9EDE8] bg-white p-5 shadow-sm md:p-6">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-[#EAF0EB] p-3 text-[#29483D]">
            <Scissors className="size-5" />
          </div>

          <div>
            <h2 className="text-lg font-semibold text-[#29483D]">
              Popular Services
            </h2>
            <p className="text-xs text-[#89938C]">
              Most booked services during this month.
            </p>
          </div>
        </div>

        {report.serviceStats.length === 0 ? (
          <p className="py-10 text-center text-sm text-[#89938C]">
            No service data available.
          </p>
        ) : (
          <div className="mt-5 space-y-5">
            {report.serviceStats.map((service) => (
              <div key={service.name}>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-medium text-[#29483D]">
                    {service.name}
                  </span>

                  <span className="text-xs text-[#89938C]">
                    {service.bookings} bookings · {money(service.revenue)}
                  </span>
                </div>

                <div className="h-2 overflow-hidden rounded-full bg-[#EEF1EC]">
                  <div
                    className="h-full rounded-full bg-[#29483D]"
                    style={{
                      width: `${
                        (service.bookings / report.maxService) * 100
                      }%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* MONTHLY BOOKINGS HISTORY */}
      <section className="rounded-2xl border border-[#E9EDE8] bg-white shadow-sm">
        <div className="border-b border-[#EEF0EC] p-5 md:p-6">
          <h2 className="text-lg font-semibold text-[#29483D]">
            Monthly Booking History
          </h2>
          <p className="mt-1 text-xs text-[#89938C]">
            All bookings for {getMonthName(selectedMonth)}.
          </p>
        </div>

        {report.monthlyBookings.length === 0 ? (
          <p className="py-12 text-center text-sm text-[#89938C]">
            No bookings found for this month.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[650px] text-left text-sm">
              <thead className="bg-[#F7F8F6] text-xs text-[#89938C]">
                <tr>
                  <th className="px-5 py-4">Client</th>
                  <th className="px-5 py-4">Service</th>
                  <th className="px-5 py-4">Branch</th>
                  <th className="px-5 py-4">Date</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4 text-right">Paid</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#EEF0EC]">
                {report.monthlyBookings.map((booking) => (
                  <tr key={booking.id}>
                    <td className="px-5 py-4">
                      <p className="font-medium text-[#29483D]">
                        {booking.customer_name}
                      </p>
                      <p className="mt-1 text-xs text-[#89938C]">
                        {booking.phone}
                      </p>
                    </td>

                    <td className="px-5 py-4 text-[#68766D]">
                      {booking.service_name}
                    </td>

                    <td className="px-5 py-4 text-[#68766D]">
                      {booking.branch_name || "—"}
                    </td>

                    <td className="px-5 py-4 text-[#68766D]">
                      {booking.booking_date}
                    </td>

                    <td className="px-5 py-4">
                      <span className="rounded-full bg-[#F1F4F0] px-3 py-1 text-xs capitalize text-[#29483D]">
                        {booking.status}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-right font-medium text-[#29483D]">
                      {money(Number(booking.amount_due || 0))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* DATA LIMIT NOTICE */}
      <p className="text-xs leading-5 text-[#89938C]">
        Report is calculated from the bookings currently loaded by the
        admin system (maximum 500 records). New and returning client
        counts are based on the earliest booking available in this data.
      </p>
    </div>
  );
}

