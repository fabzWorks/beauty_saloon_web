import { useMemo, useState, type ReactNode } from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  Sparkles,
  Users,
  CalendarCheck,
  CircleDot,
  Phone,
  CreditCard,
} from "lucide-react";
import type { BookingRow } from "@/features/booking/api/bookings.functions";
import { SalonLoader } from "@/shared/components/SalonLoader";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { pkr } from "@/features/booking/model/payments";

function formatDate(date: Date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getStatus(status: string) {
  if (status === "confirmed") {
    return {
      label: "Confirmed",
      style: "bg-emerald-50 text-emerald-700 border-emerald-200",
      dot: "bg-emerald-500",
    };
  }

  if (status === "cancelled") {
    return {
      label: "Cancelled",
      style: "bg-rose-50 text-rose-700 border-rose-200",
      dot: "bg-rose-500",
    };
  }

  return {
    label: "Pending",
    style: "bg-amber-50 text-amber-700 border-amber-200",
    dot: "bg-amber-500",
  };
}

export function AppointmentCalendar({
  bookings,
  loading,
}: {
  bookings: BookingRow[];
  loading: boolean;
}) {
  const [currentMonth, setCurrentMonth] = useState(() => new Date());
  const [selectedDate, setSelectedDate] = useState(() => formatDate(new Date()));
  const [activeBooking, setActiveBooking] = useState<BookingRow | null>(null);

  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Karachi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

  const monthName = currentMonth.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  const days = useMemo(() => {
    const first = new Date(year, month, 1);
    const last = new Date(year, month + 1, 0);
    const offset = (first.getDay() + 6) % 7;
    const total = Math.ceil((offset + last.getDate()) / 7) * 7;

    return Array.from({ length: total }, (_, i) => {
      const day = i - offset + 1;
      return day > 0 && day <= last.getDate() ? new Date(year, month, day) : null;
    });
  }, [year, month]);

  const monthBookings = bookings.filter((b) => {
    const date = new Date(`${b.booking_date}T00:00:00`);
    return (
      date.getFullYear() === year &&
      date.getMonth() === month &&
      b.booking_date >= today &&
      (b.status === "pending" || b.status === "confirmed")
    );
  });

  const bookingCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    monthBookings.forEach((b) => {
      counts[b.booking_date] = (counts[b.booking_date] || 0) + 1;
    });
    return counts;
  }, [monthBookings]);

  const selectedBookings = useMemo(
    () =>
      bookings
        .filter(
          (b) =>
            b.booking_date === selectedDate &&
            b.booking_date >= today &&
            (b.status === "pending" || b.status === "confirmed"),
        )
        .sort((a, b) => a.slot.localeCompare(b.slot)),
    [bookings, selectedDate, today],
  );

  const confirmedCount = monthBookings.filter((b) => b.status === "confirmed").length;

  const pendingCount = monthBookings.filter((b) => b.status === "pending").length;

  const goToMonth = (direction: number) => {
    const next = new Date(year, month + direction, 1);
    setCurrentMonth(next);
    setSelectedDate(formatDate(next));
  };

  return (
    <section className="relative space-y-6 overflow-hidden rounded-3xl border border-pink-100 bg-white p-4 shadow-sm sm:p-6 lg:p-7">
      <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-pink-100/60 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-20 h-64 w-64 rounded-full bg-purple-100/50 blur-3xl" />

      <div className="relative flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-pink-500 to-purple-600 text-white shadow-lg shadow-pink-200">
            <CalendarDays className="h-6 w-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold tracking-tight text-gray-900">
                Appointment Calendar
              </h2>
              <Sparkles className="h-4 w-4 text-pink-500" />
            </div>
            <p className="mt-1 text-sm text-gray-500">Your salon schedule, beautifully organized</p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            const now = new Date();
            setCurrentMonth(now);
            setSelectedDate(formatDate(now));
          }}
          className="rounded-xl border border-pink-200 bg-pink-50 px-4 py-2.5 text-sm font-semibold text-pink-700 transition hover:bg-pink-100"
        >
          Go to Today
        </button>
      </div>

      <div className="relative grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-pink-100 bg-gradient-to-br from-pink-50 to-white p-4 dark:bg-none dark:bg-card">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">
              Total Bookings
            </span>
            <CalendarCheck className="h-5 w-5 text-pink-500" />
          </div>
          <p className="mt-3 text-3xl font-bold text-gray-900">{monthBookings.length}</p>
          <p className="mt-1 text-xs text-gray-500">This month</p>
        </div>

        <div className="rounded-2xl border border-emerald-100 bg-gradient-to-br from-emerald-50 to-white p-4 dark:bg-none dark:bg-card">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">
              Confirmed
            </span>
            <CircleDot className="h-5 w-5 text-emerald-500" />
          </div>
          <p className="mt-3 text-3xl font-bold text-gray-900">{confirmedCount}</p>
          <p className="mt-1 text-xs text-gray-500">Ready for appointments</p>
        </div>

        <div className="rounded-2xl border border-amber-100 bg-gradient-to-br from-amber-50 to-white p-4 dark:bg-none dark:bg-card">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">
              Pending
            </span>
            <Clock className="h-5 w-5 text-amber-500" />
          </div>
          <p className="mt-3 text-3xl font-bold text-gray-900">{pendingCount}</p>
          <p className="mt-1 text-xs text-gray-500">Awaiting confirmation</p>
        </div>
      </div>

      <div className="relative grid grid-cols-1 gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="rounded-2xl border border-gray-100 bg-white p-3 shadow-sm sm:p-5">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-pink-500">
                Your schedule
              </p>
              <h3 className="mt-1 text-xl font-bold text-gray-900">{monthName}</h3>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => goToMonth(-1)}
                className="rounded-xl border border-gray-200 p-2.5 text-gray-600 transition hover:border-pink-300 hover:bg-pink-50 hover:text-pink-600"
                aria-label="Previous month"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => goToMonth(1)}
                className="rounded-xl border border-gray-200 p-2.5 text-gray-600 transition hover:border-pink-300 hover:bg-pink-50 hover:text-pink-600"
                aria-label="Next month"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 sm:gap-2">
            {["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"].map((day) => (
              <div
                key={day}
                className="py-2 text-center text-[10px] font-bold tracking-wider text-gray-400 sm:text-xs"
              >
                {day}
              </div>
            ))}

            {days.map((date, index) => {
              if (!date) {
                return <div key={`empty-${index}`} className="min-h-[65px] sm:min-h-[82px]" />;
              }

              const dateKey = formatDate(date);
              const count = bookingCounts[dateKey] || 0;
              const selected = selectedDate === dateKey;
              const isToday = today === dateKey;

              return (
                <button
                  key={dateKey}
                  type="button"
                  onClick={() => setSelectedDate(dateKey)}
                  className={`group relative flex min-h-[65px] flex-col items-center justify-center gap-1 rounded-xl border transition-all duration-200 sm:min-h-[82px] ${
                    selected
                      ? "border-pink-500 bg-gradient-to-br from-pink-500 to-purple-600 text-white shadow-lg shadow-pink-200"
                      : isToday
                        ? "border-pink-300 bg-pink-50 text-pink-700"
                        : "border-transparent bg-gray-50 text-gray-700 hover:border-pink-200 hover:bg-pink-50"
                  }`}
                >
                  <span className="text-sm font-bold sm:text-base">{date.getDate()}</span>

                  {count > 0 && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[9px] font-bold sm:text-[10px] ${
                        selected ? "bg-white/20 text-white" : "bg-pink-100 text-pink-700"
                      }`}
                    >
                      {count} {count === 1 ? "booking" : "bookings"}
                    </span>
                  )}

                  {isToday && !selected && (
                    <span className="absolute bottom-1 h-1 w-1 rounded-full bg-pink-500" />
                  )}
                </button>
              );
            })}
          </div>

          <div className="mt-5 flex flex-wrap gap-4 border-t border-gray-100 pt-4">
            {[
              ["bg-emerald-500", "Confirmed"],
              ["bg-amber-500", "Pending"],
              ["bg-rose-500", "Cancelled"],
            ].map(([color, label]) => (
              <div key={label} className="flex items-center gap-2">
                <span className={`h-2 w-2 rounded-full ${color}`} />
                <span className="text-xs text-gray-500">{label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col rounded-2xl border border-gray-100 bg-gradient-to-br from-pink-50/70 via-white to-purple-50/70 p-4 sm:p-5 dark:bg-none dark:bg-card">
          <div className="mb-4">
            <p className="text-xs font-semibold uppercase tracking-widest text-pink-500">
              Daily schedule
            </p>
            <h3 className="mt-1 text-lg font-bold text-gray-900">
              {new Date(`${selectedDate}T00:00:00`).toLocaleDateString("en-US", {
                weekday: "long",
                day: "numeric",
                month: "long",
              })}
            </h3>
            <p className="mt-1 text-sm text-gray-500">
              {selectedBookings.length} appointments scheduled
            </p>
          </div>

          {loading ? (
            <div className="flex flex-1 items-center justify-center gap-2 py-12 text-sm text-gray-500">
              <SalonLoader variant="inline" message="Loading appointments" />
              Loading appointments
            </div>
          ) : selectedBookings.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-pink-200 bg-white/70 px-4 py-10 text-center">
              <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-pink-100 text-pink-500">
                <CalendarDays className="h-7 w-7" />
              </div>
              <p className="font-semibold text-gray-800">A little free time!</p>
              <p className="mt-1 text-sm text-gray-500">
                {selectedDate < today
                  ? "Past and cancelled bookings are kept in Bookings → History."
                  : "No active appointments booked for this day."}
              </p>
            </div>
          ) : (
            <div className="max-h-[520px] flex-1 space-y-3 overflow-y-auto pr-1">
              {selectedBookings.map((booking) => {
                const status = getStatus(String(booking.status));

                return (
                  <button
                    key={booking.id}
                    type="button"
                    onClick={() => setActiveBooking(booking)}
                    className="rounded-2xl border border-white bg-white p-4 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md"
                    aria-label={`View booking details for ${booking.customer_name}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate font-bold text-gray-900">{booking.customer_name}</p>
                        <p className="mt-1 truncate text-sm text-pink-600">
                          {booking.service_name}
                        </p>
                      </div>

                      <span
                        className={`shrink-0 rounded-full border px-2.5 py-1 text-[10px] font-bold ${status.style}`}
                      >
                        {status.label}
                      </span>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-gray-100 pt-3 text-xs text-gray-500">
                      <span className="flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 text-pink-500" />
                        {booking.slot}
                      </span>

                      {booking.branch_name && (
                        <span className="flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5 text-pink-500" />
                          {booking.branch_name}
                        </span>
                      )}
                    </div>

                    <div className="mt-3 flex items-center justify-between">
                      <span className="text-[10px] font-medium text-gray-400">
                        REF: {booking.reference}
                      </span>
                      <span className={`h-2 w-2 rounded-full ${status.dot}`} />
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          <div className="mt-4 flex items-center gap-2 rounded-xl border border-pink-100 bg-white/80 p-3 text-xs text-gray-500">
            <Users className="h-4 w-4 shrink-0 text-pink-500" />
            <span>Appointments are synced with your booking records.</span>
          </div>
        </div>
      </div>
      <Dialog
        open={activeBooking !== null}
        onOpenChange={(open) => !open && setActiveBooking(null)}
      >
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
          {activeBooking && (
            <>
              <DialogHeader>
                <DialogTitle>{activeBooking.customer_name}</DialogTitle>
                <DialogDescription>Booking details · {activeBooking.reference}</DialogDescription>
              </DialogHeader>
              <div className="grid gap-3 sm:grid-cols-2">
                <Detail label="Status" value={getStatus(activeBooking.status).label} />
                <Detail label="Service" value={activeBooking.service_name} />
                <Detail
                  label="Date"
                  value={new Date(`${activeBooking.booking_date}T00:00:00`).toLocaleDateString(
                    "en-PK",
                    { weekday: "long", day: "numeric", month: "long", year: "numeric" },
                  )}
                />
                <Detail label="Time" value={activeBooking.slot} />
                <Detail label="Branch" value={activeBooking.branch_name || "—"} />
                <Detail
                  label="Location"
                  value={activeBooking.branch_address || "Address not provided"}
                />
                <Detail
                  label="Customer phone"
                  value={activeBooking.phone || "—"}
                  icon={<Phone className="size-4" />}
                />
                <Detail
                  label="Payment"
                  value={`${activeBooking.method_name || "Not selected"} · ${activeBooking.payment_status || "pending"}`}
                  icon={<CreditCard className="size-4" />}
                />
                <Detail label="Total" value={pkr(activeBooking.total_amount)} />
                <Detail label="Amount due" value={pkr(activeBooking.amount_due)} />
                {!!activeBooking.cancellation_reason && (
                  <Detail label="Cancellation reason" value={activeBooking.cancellation_reason} />
                )}
                {!!activeBooking.notes && <Detail label="Notes" value={activeBooking.notes} />}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}

function Detail({ label, value, icon }: { label: string; value: string; icon?: ReactNode }) {
  return (
    <div className="rounded-xl border border-border bg-card p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 flex items-start gap-2 text-sm font-medium">
        {icon}
        <span>{value}</span>
      </p>
    </div>
  );
}
