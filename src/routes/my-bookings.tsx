import { createFileRoute, Link, redirect, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { CalendarDays, Clock3, LogOut, MapPin, RefreshCw, Sparkles } from "lucide-react";
import { listCustomerBookings } from "@/features/booking/api/bookings.functions";
import { getActiveTenantSlug } from "@/infrastructure/api/client";
import type { BookingStatus } from "@/features/booking/api/bookings.functions";
import { pkr } from "@/features/booking/model/payments";
import { supabase } from "@/infrastructure/supabase/client";
import { SalonLoader } from "@/shared/components/SalonLoader";
import { apiRequest } from "@/infrastructure/api/client";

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
  completed: "bg-primary/15 text-primary",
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

function karachiTodayKey() {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Karachi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const part = (type: "year" | "month" | "day") =>
    parts.find((item) => item.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

function MyBookingsPage() {
  const [reviewingId, setReviewingId] = useState<string | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [reviewMessage, setReviewMessage] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 8;
  const { user } = Route.useRouteContext();
  const navigate = useNavigate();
  const fetchBookings = useServerFn(listCustomerBookings);
  const bookingsQuery = useQuery({
    queryKey: ["customer-bookings"],
    queryFn: () => fetchBookings({ data: { tenantSlug: getActiveTenantSlug() } }),
  });
  const loyaltyQuery = useQuery({
    queryKey: ["customer-loyalty", getActiveTenantSlug(), user.id],
    queryFn: () =>
      apiRequest<{
        data: {
          completedVisits: number;
          isRegular: boolean;
          nextMilestone: number;
          rewards: {
            id: string;
            reward_title: string;
            gift: string;
            expires_at: string | null;
            redeemed_at: string | null;
          }[];
          offers: {
            id: string;
            title: string;
            description: string;
            gift: string;
            min_visits: number;
            expires_at: string;
          }[];
        };
      }>("/api/customer/loyalty"),
    refetchInterval: 60_000,
  });

  async function signOut() {
    await supabase.auth.signOut();
    await navigate({ to: "/customer-login" });
  }

  const allBookings = bookingsQuery.data?.bookings ?? [];
  const todayKey = karachiTodayKey();
  // Keep the cancelled appointment visible on its scheduled day, then remove
  // it from the customer's current list. Admin records remain intact.
  const bookings = allBookings.filter(
    (booking) => !(booking.status === "cancelled" && booking.booking_date < todayKey),
  );
  const pageCount = Math.max(1, Math.ceil(bookings.length / pageSize));
  const pageBookings = bookings.slice((page - 1) * pageSize, page * pageSize);
  useEffect(() => setPage(1), [user.id]);
  useEffect(() => {
    if (page > pageCount) setPage(pageCount);
  }, [page, pageCount]);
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

      {loyaltyQuery.data?.data && (
        <section className="mt-6 rounded-2xl border border-primary/20 bg-primary/5 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-medium">Salon loyalty</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {loyaltyQuery.data.data.completedVisits} completed visits ·{" "}
                {loyaltyQuery.data.data.isRegular
                  ? "Regular customer"
                  : `${Math.max(0, 10 - loyaltyQuery.data.data.completedVisits)} visits to regular status`}
              </p>
            </div>
            {loyaltyQuery.data.data.isRegular && (
              <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                Regular customer
              </span>
            )}
          </div>
          {loyaltyQuery.data.data.offers.map((offer) => (
            <div key={offer.id} className="mt-3 rounded-xl border border-border bg-background p-3">
              <p className="font-medium">
                {offer.title}: {offer.gift}
              </p>
              {offer.description && (
                <p className="mt-1 text-sm text-muted-foreground">{offer.description}</p>
              )}
              <p className="mt-1 text-xs text-muted-foreground">
                Valid until {new Date(offer.expires_at).toLocaleString()}
              </p>
            </div>
          ))}
          {loyaltyQuery.data.data.rewards.map((reward) => (
            <div key={reward.id} className="mt-3 rounded-xl border border-border bg-background p-3">
              <p className="font-medium">Reward unlocked: {reward.reward_title}</p>
              <p className="text-sm text-muted-foreground">
                {reward.gift}
                {reward.expires_at
                  ? ` · Expires ${new Date(reward.expires_at).toLocaleString()}`
                  : ""}
                {reward.redeemed_at ? " · Redeemed" : ""}
              </p>
            </div>
          ))}
        </section>
      )}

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
          {pageBookings.map((booking) => (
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
              {booking.payment_status && (
                <p className="mt-3 text-sm">
                  Payment: <span className="font-medium">{booking.payment_status}</span>
                  {booking.refund_status && booking.refund_status !== "none"
                    ? ` · Refund ${booking.refund_status}: ${pkr(booking.refund_amount ?? 0)}`
                    : ""}
                </p>
              )}
              {booking.status === "cancelled" && (
                <p className="mt-2 rounded-xl bg-muted p-3 text-sm">
                  Cancelled
                  {booking.cancelled_at
                    ? ` ${new Date(booking.cancelled_at).toLocaleString()}`
                    : ""}
                  : {booking.cancellation_reason || "The salon cancelled this appointment."}
                  {booking.refund_reference ? ` · Refund ref ${booking.refund_reference}` : ""}
                </p>
              )}
              {booking.proof_image_url && (
                <figure className="mt-4">
                  <img
                    src={booking.proof_image_url}
                    alt="Timestamped salon handover proof"
                    className="max-h-72 rounded-xl object-cover"
                  />
                  <figcaption className="mt-1 text-xs text-muted-foreground">
                    Handover proof ·{" "}
                    {booking.proof_captured_at
                      ? new Date(booking.proof_captured_at).toLocaleString()
                      : ""}
                  </figcaption>
                </figure>
              )}
              {booking.status === "completed" && (
                <div className="mt-4">
                  <button
                    type="button"
                    onClick={() => {
                      setReviewingId(reviewingId === booking.id ? null : booking.id);
                      setReviewMessage("");
                    }}
                    className="rounded-full border border-primary px-4 py-2 text-sm font-medium text-primary"
                  >
                    Leave Verified Review
                  </button>
                  {reviewingId === booking.id && (
                    <form
                      className="mt-3 grid gap-3 rounded-xl border border-border p-4 sm:grid-cols-[120px_1fr_auto]"
                      onSubmit={async (event) => {
                        event.preventDefault();
                        setReviewMessage("");
                        try {
                          await apiRequest(
                            `/api/customer/services/${encodeURIComponent(booking.service_id)}/review`,
                            {
                              method: "PUT",
                              body: JSON.stringify({ rating, comment, bookingId: booking.id }),
                            },
                          );
                          setReviewMessage("Verified review saved. Thank you!");
                          setReviewingId(null);
                        } catch (error) {
                          setReviewMessage((error as Error).message);
                        }
                      }}
                    >
                      <label className="text-sm">
                        Rating
                        <select
                          value={rating}
                          onChange={(event) => setRating(Number(event.target.value))}
                          className="mt-1 block h-10 rounded-lg border bg-background px-2"
                        >
                          {[5, 4, 3, 2, 1].map((value) => (
                            <option key={value}>{value}</option>
                          ))}
                        </select>
                      </label>
                      <label className="text-sm">
                        Your review
                        <textarea
                          required
                          minLength={1}
                          maxLength={1000}
                          value={comment}
                          onChange={(event) => setComment(event.target.value)}
                          className="mt-1 block min-h-10 w-full rounded-lg border bg-background p-2"
                        />
                      </label>
                      <button className="self-end rounded-full bg-primary px-4 py-2 text-sm text-primary-foreground">
                        Submit review
                      </button>
                    </form>
                  )}
                  {reviewMessage && <p className="mt-2 text-sm text-primary">{reviewMessage}</p>}
                </div>
              )}
              <CustomerSubstitutions bookingId={booking.id} />
              <CustomerPayment booking={booking} />
              {!!booking.alternate_options?.length && (
                <div className="mt-4">
                  <p className="text-sm font-medium">Alternative available slots</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {booking.alternate_options.map((option) => (
                      <Link
                        key={`${option.branch_id}-${option.booking_date}-${option.slot}`}
                        to="/booking"
                        search={{
                          branch: option.branch_id,
                          date: option.booking_date,
                          slot: option.slot,
                          service: booking.service_id,
                        }}
                        className="rounded-xl border border-border px-3 py-2 text-sm hover:border-primary"
                      >
                        {option.branch_name} · {option.booking_date} · {option.slot}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
      {bookings.length > pageSize && (
        <nav
          aria-label="Booking history pages"
          className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3"
        >
          <p className="text-sm text-muted-foreground">
            Showing {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, bookings.length)} of{" "}
            {bookings.length}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPage((value) => Math.max(1, value - 1))}
              disabled={page === 1}
              className="rounded-full border border-border px-4 py-2 text-sm disabled:opacity-40"
            >
              Previous
            </button>
            <span className="min-w-16 text-center text-sm">
              {page} / {pageCount}
            </span>
            <button
              type="button"
              onClick={() => setPage((value) => Math.min(pageCount, value + 1))}
              disabled={page === pageCount}
              className="rounded-full border border-border px-4 py-2 text-sm disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </nav>
      )}
    </section>
  );
}

function CustomerSubstitutions({ bookingId }: { bookingId: string }) {
  const [message, setMessage] = useState("");
  const query = useQuery({
    queryKey: ["booking-substitutions", bookingId],
    queryFn: () =>
      apiRequest<{
        data: {
          id: string;
          substitution_type: string;
          original_label: string;
          suggested_label: string;
          price_delta: number;
          reason: string;
          status: string;
        }[];
      }>(`/api/customer/bookings/${encodeURIComponent(bookingId)}/substitutions`),
  });
  if (!query.data?.data.length) return null;
  return (
    <div className="mt-4 space-y-2">
      {query.data.data.map((item) => (
        <div key={item.id} className="rounded-xl border border-border p-3">
          <p className="text-sm font-medium">
            {item.original_label} → {item.suggested_label} · {item.status}
          </p>
          <p className="text-xs text-muted-foreground">
            {item.reason} · Rs. {item.price_delta} change
          </p>
          {item.status === "pending" && (
            <div className="mt-2 flex gap-2">
              <button
                type="button"
                onClick={async () => {
                  try {
                    await apiRequest(`/api/customer/substitutions/${item.id}/respond`, {
                      method: "PATCH",
                      body: JSON.stringify({ approve: true }),
                    });
                    await query.refetch();
                    setMessage("Option approved.");
                  } catch (error) {
                    setMessage((error as Error).message);
                  }
                }}
                className="rounded-full bg-primary px-3 py-1 text-xs text-primary-foreground"
              >
                Approve
              </button>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await apiRequest(`/api/customer/substitutions/${item.id}/respond`, {
                      method: "PATCH",
                      body: JSON.stringify({ approve: false }),
                    });
                    await query.refetch();
                    setMessage("Option declined. You can choose a new slot.");
                  } catch (error) {
                    setMessage((error as Error).message);
                  }
                }}
                className="rounded-full border px-3 py-1 text-xs"
              >
                Decline
              </button>
            </div>
          )}
        </div>
      ))}
      {!!message && (
        <p className="text-xs text-muted-foreground">
          {message}{" "}
          <Link to="/booking" className="text-primary underline">
            Reschedule
          </Link>
        </p>
      )}
    </div>
  );
}

function CustomerPayment({
  booking,
}: {
  booking: import("@/features/booking/api/bookings.functions").BookingRow;
}) {
  const [method, setMethod] = useState("easypaisa");
  const [reference, setReference] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  if (
    booking.status !== "confirmed" ||
    booking.payment_status !== "unpaid" ||
    booking.plan === "onplace"
  )
    return null;
  return (
    <form
      className="mt-4 rounded-xl border border-primary/25 bg-primary/5 p-4"
      onSubmit={async (event) => {
        event.preventDefault();
        setSaving(true);
        setMessage("");
        try {
          await apiRequest(`/api/bookings/mine/${encodeURIComponent(booking.id)}/payment`, {
            method: "PATCH",
            body: JSON.stringify({ methodId: method, transactionId: reference }),
          });
          setMessage("Payment reference submitted for salon verification.");
        } catch (error) {
          setMessage((error as Error).message);
        } finally {
          setSaving(false);
        }
      }}
    >
      <p className="font-medium">Payment unlocked after slot confirmation</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <select
          value={method}
          onChange={(event) => setMethod(event.target.value)}
          className="min-h-10 rounded-lg border bg-background px-3"
        >
          <option value="easypaisa">EasyPaisa</option>
          <option value="jazzcash">JazzCash</option>
          <option value="bank">Bank transfer</option>
        </select>
        <input
          required
          minLength={4}
          maxLength={120}
          value={reference}
          onChange={(event) => setReference(event.target.value)}
          placeholder="Transaction reference"
          className="min-h-10 flex-1 rounded-lg border bg-background px-3"
        />
        <button
          disabled={saving}
          className="rounded-full bg-primary px-4 text-sm text-primary-foreground"
        >
          {saving ? "Sending…" : "Submit payment"}
        </button>
      </div>
      {message && <p className="mt-2 text-sm">{message}</p>}
    </form>
  );
}
