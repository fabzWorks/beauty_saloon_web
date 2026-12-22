import { createFileRoute, Link, redirect, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { CalendarDays, Clock3, LogOut, MapPin, RefreshCw, Sparkles } from "lucide-react";
import { listCustomerBookings } from "@/features/booking/api/bookings.functions";
import { getActiveTenantSlug } from "@/infrastructure/api/client";
import type { BookingStatus } from "@/features/booking/api/bookings.functions";
import { pkr } from "@/features/booking/model/payments";
import { supabase } from "@/infrastructure/supabase/client";
import { SalonLoader } from "@/shared/components/SalonLoader";

export const Route = createFileRoute("/my-bookings")({
  ssr: false,
  beforeLoad: async () => {
    let user = null;

    try {
      const { data, error } = await supabase.auth.getUser();
      if (!error) user = data.user;
    } catch (error) {
      console.warn("Could not verify customer session", error);
    }

    if (!user) {
      throw redirect({
        to: "/customer-login",
        search: { mode: "signup" },
      });
    }
    return { user };
  },
  head: () => ({
    meta: [{ title: "My Bookings | Lush Beauty Salon" }, { name: "robots", content: "noindex" }],
  }),
  component: MyBookingsPage,
});

const STATUS_STYLES: Record<BookingStatus, string> = {
  pending: "bg-amber-500/15 text-amber-700 dark:text-amber-400",
  confirmed: "bg-whatsapp/15 text-whatsapp",
  cancelled: "bg-destructive/15 text-destructive",
};

function formatBookingDate(value: string) {
  const date = new Date(`${value}T12:00:00`);
  return new Intl.DateTimeFormat("en-PK", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

function MyBookingsPage() {
  const { user } = Route.useRouteContext();
  const navigate = useNavigate();
  const fetchBookings = useServerFn(listCustomerBookings);
  const bookingsQuery = useQuery({
    queryKey: ["customer-bookings"],
    queryFn: () => fetchBookings({ data: { tenantSlug: getActiveTenantSlug() } }),
  });

  async function signOut() {
    await supabase.auth.signOut();
    await navigate({ to: "/customer-login" });
  }

  const bookings = bookingsQuery.data?.bookings ?? [];
  const customerName = [
    user.user_metadata["full_name"],
    user.user_metadata["name"],
    user.user_metadata["display_name"],
  ]
    .find((value): value is string => typeof value === "string")
    ?.trim()
    .split(/\s+/)[0];
  const displayName = (
    customerName ||
    user.email?.split("@")[0]?.replace(/[._-]+/g, " ") ||
    "there"
  ).replace(/^\p{L}/u, (letter) => letter.toLocaleUpperCase());

  return (
    <section className="mx-auto min-h-[65vh] page-shell py-12 md:py-16">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-script text-3xl text-primary">Welcome, {displayName}</p>
          <h1 className="mt-1 text-3xl font-semibold">My bookings</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {user.email} · Check the status and details of your appointments.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => void bookingsQuery.refetch()}
            disabled={bookingsQuery.isFetching}
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border px-4 text-sm font-medium hover:bg-muted disabled:opacity-60"
          >
            {bookingsQuery.isFetching ? (
              <SalonLoader variant="inline" message="Refreshing your appointments" />
            ) : (
              <RefreshCw className="size-4" aria-hidden />
            )}
            Refresh
          </button>
          <button
            type="button"
            onClick={() => void signOut()}
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border px-4 text-sm font-medium hover:bg-muted"
          >
            <LogOut className="size-4" aria-hidden /> Sign out
          </button>
        </div>
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-primary/5 p-5">
        <div>
          <p className="font-medium">Ready for your next appointment?</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Choose a service and reserve a time at your preferred branch.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/booking-assistant"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-primary/20 bg-background px-5 text-sm font-medium text-primary hover:bg-primary/5"
          >
            <Sparkles className="size-4" aria-hidden /> Chat to book
          </Link>
          <Link
            to="/booking"
            className="inline-flex min-h-11 items-center justify-center rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            Book an appointment
          </Link>
        </div>
      </div>

      {bookingsQuery.isLoading ? (
        <SalonLoader message="Loading your appointments" />
      ) : bookingsQuery.isError || bookingsQuery.data?.error ? (
        <div
          role="alert"
          className="mt-8 rounded-2xl border border-destructive/30 bg-destructive/5 p-5 text-sm text-destructive"
        >
          {bookingsQuery.data?.error ??
            "We couldn't load your bookings. Please refresh and try again."}
        </div>
      ) : bookings.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-border px-5 py-14 text-center">
          <CalendarDays className="mx-auto size-9 text-muted-foreground" aria-hidden />
          <h2 className="mt-4 text-lg font-semibold">No bookings yet</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Bookings you make while signed in will appear here.
          </p>
          <Link
            to="/booking"
            className="mt-5 inline-flex min-h-11 items-center justify-center rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            Explore available services
          </Link>
        </div>
      ) : (
        <div className="mt-8 space-y-4">
          {bookings.map((booking) => (
            <article
              key={booking.id}
              className="rounded-2xl border border-border bg-card p-5 shadow-sm md:p-6"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs text-muted-foreground">Reference {booking.reference}</p>
                  <h2 className="mt-1 text-lg font-semibold">{booking.service_name}</h2>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-medium capitalize ${STATUS_STYLES[booking.status]}`}
                >
                  {booking.status}
                </span>
              </div>

              <div className="mt-5 grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
                <div className="flex items-start gap-2">
                  <CalendarDays className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                  <span>{formatBookingDate(booking.booking_date)}</span>
                </div>
                <div className="flex items-start gap-2">
                  <Clock3 className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                  <span>{booking.slot || "Flexible time"}</span>
                </div>
                <div className="flex items-start gap-2">
                  <MapPin className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                  <span>{booking.branch_name || "Branch to be confirmed"}</span>
                </div>
                <div>
                  <p className="font-medium">{pkr(booking.amount_due)} due</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {booking.method_name} · {booking.plan} · Total {pkr(booking.total_amount)}
                  </p>
                </div>
              </div>
              {booking.branch_address && (
                <p className="mt-3 text-xs text-muted-foreground">{booking.branch_address}</p>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
