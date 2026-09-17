import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import {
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
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { getIsAdmin, listBookings, updateBooking } from "@/lib/bookings.functions";
import type { BookingRow, BookingStatus } from "@/lib/bookings.functions";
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


export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({
    meta: [
      { title: "Bookings Admin | Lush Beauty Salon Rawalpindi" },
      {
        name: "description",
        content: "Internal dashboard to review, confirm and follow up on Lush Beauty Salon bookings.",
      },
      { property: "og:title", content: "Bookings Admin | Lush Beauty Salon Rawalpindi" },
      {
        property: "og:description",
        content: "Internal dashboard for the salon team to manage bookings and WhatsApp confirmations.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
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

const STATUS_STYLES: Record<BookingStatus, string> = {
  pending: "bg-amber-500/15 text-amber-700 dark:text-amber-400",
  confirmed: "bg-whatsapp/15 text-whatsapp",
  cancelled: "bg-destructive/15 text-destructive",
};

function AdminPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const fetchIsAdmin = useServerFn(getIsAdmin);
  const fetchBookings = useServerFn(listBookings);
  const saveBooking = useServerFn(updateBooking);

  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | BookingStatus>("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [showTemplates, setShowTemplates] = useState(false);
  const [templates, setTemplates] = useState<Record<BookingStatus, string>>(DEFAULT_TEMPLATES);
  const [savedAt, setSavedAt] = useState<string | null>(null);

  useEffect(() => {
    setTemplates(loadTemplates());
  }, []);


  const adminQuery = useQuery({ queryKey: ["is-admin"], queryFn: () => fetchIsAdmin({}) });
  const isAdmin = adminQuery.data?.isAdmin ?? false;

  const bookingsQuery = useQuery({
    queryKey: ["bookings"],
    queryFn: () => fetchBookings({}),
    enabled: isAdmin,
  });

  const mutation = useMutation({
    mutationFn: (vars: { id: string; status?: BookingStatus; whatsappSent?: boolean }) =>
      saveBooking({ data: vars }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["bookings"] }),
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
    }),
    [bookings],
  );

  if (adminQuery.isLoading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="size-6 animate-spin text-primary" aria-hidden />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <section className="mx-auto max-w-md px-4 py-20 text-center">
        <h1 className="text-2xl font-medium">Admin access required</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          Your account is signed in but has no admin role yet. Ask the salon owner to grant admin access
          to this account, then reload this page.
        </p>
        <button
          type="button"
          onClick={async () => {
            await supabase.auth.signOut();
            void navigate({ to: "/auth" });
          }}
          className="mt-6 inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-primary px-5 text-sm font-medium"
        >
          <LogOut className="size-4" aria-hidden />
          Sign out
        </button>
      </section>
    );
  }

  return (
    <section className="mx-auto page-shell py-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-script text-3xl text-primary">Salon desk</p>
          <h1 className="mt-1 text-2xl font-medium md:text-3xl">Bookings admin</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Review requests, confirm slots and track WhatsApp follow-ups.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <NotificationsBell />
          <button
            type="button"
            onClick={() => setShowTemplates((v) => !v)}
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border px-4 text-sm font-medium transition-colors hover:bg-accent"
          >
            <MessageSquareText className="size-4" aria-hidden />
            Message templates
          </button>
          <button
            type="button"
            onClick={() =>
              downloadCsv(`lush-bookings-${new Date().toISOString().slice(0, 10)}.csv`, bookingsToCsv(filtered))
            }
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border px-4 text-sm font-medium transition-colors hover:bg-accent"
          >
            <Download className="size-4" aria-hidden />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => void bookingsQuery.refetch()}
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-primary px-4 text-sm font-medium transition-colors hover:bg-accent"
          >
            <RefreshCw className={`size-4 ${bookingsQuery.isFetching ? "animate-spin" : ""}`} aria-hidden />
            Refresh
          </button>

          <button
            type="button"
            onClick={async () => {
              await supabase.auth.signOut();
              void navigate({ to: "/auth" });
            }}
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border px-4 text-sm font-medium transition-colors hover:bg-accent"
          >
            <LogOut className="size-4" aria-hidden />
            Sign out
          </button>
        </div>
      </div>

      <div className="mt-8 grid gap-3 sm:grid-cols-4">
        {(["all", "pending", "confirmed", "cancelled"] as const).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            className={`rounded-2xl border p-4 text-left transition-colors ${
              filter === key ? "border-primary bg-accent/50" : "border-border bg-card hover:bg-accent/30"
            }`}
          >
            <p className="text-xs uppercase tracking-wide text-muted-foreground">{key}</p>
            <p className="mt-1 text-2xl font-semibold">{counts[key]}</p>
          </button>
        ))}
      </div>

      <div className="mt-6 flex items-center gap-2 rounded-full border border-border bg-card px-4">
        <Search className="size-4 text-muted-foreground" aria-hidden />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by reference, name, phone or service"
          className="min-h-11 w-full bg-transparent text-sm outline-none"
          aria-label="Search bookings"
        />
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
        <label className="flex items-center gap-2">
          <span className="text-muted-foreground">From</span>
          <input
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className="min-h-11 rounded-full border border-border bg-card px-4 text-sm"
          />
        </label>
        <label className="flex items-center gap-2">
          <span className="text-muted-foreground">To</span>
          <input
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className="min-h-11 rounded-full border border-border bg-card px-4 text-sm"
          />
        </label>
        {(from || to) && (
          <button
            type="button"
            onClick={() => {
              setFrom("");
              setTo("");
            }}
            className="text-sm text-primary underline underline-offset-4"
          >
            Clear dates
          </button>
        )}
        <span className="text-muted-foreground">{filtered.length} shown</span>
      </div>

      {showTemplates && (
        <div className="mt-6 rounded-2xl border border-border bg-card p-5">
          <h2 className="text-lg font-medium">WhatsApp message templates</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Tokens: {TEMPLATE_TOKENS.join(" ")}
          </p>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            {(["pending", "confirmed", "cancelled"] as const).map((status) => (
              <label key={status} className="block text-sm">
                <span className="capitalize text-muted-foreground">{status}</span>
                <textarea
                  value={templates[status]}
                  onChange={(e) => setTemplates((t) => ({ ...t, [status]: e.target.value }))}
                  rows={6}
                  className="mt-1 w-full rounded-xl border border-border bg-background p-3 text-sm outline-none focus:border-primary"
                />
              </label>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => {
                saveTemplates(templates);
                setSavedAt(new Date().toLocaleTimeString());
              }}
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground"
            >
              <Save className="size-4" aria-hidden />
              Save templates
            </button>
            <button
              type="button"
              onClick={() => {
                setTemplates({ ...DEFAULT_TEMPLATES });
                saveTemplates({ ...DEFAULT_TEMPLATES });
                setSavedAt(new Date().toLocaleTimeString());
              }}
              className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border px-5 text-sm font-medium transition-colors hover:bg-accent"
            >
              <RotateCcw className="size-4" aria-hidden />
              Reset to defaults
            </button>
            {savedAt && <span className="text-xs text-muted-foreground">Saved at {savedAt}</span>}
          </div>
        </div>
      )}



      {bookingsQuery.isLoading && (
        <div className="mt-10 flex justify-center">
          <Loader2 className="size-6 animate-spin text-primary" aria-hidden />
        </div>
      )}

      {!bookingsQuery.isLoading && filtered.length === 0 && (
        <p className="mt-10 text-center text-sm text-muted-foreground">No bookings to show yet.</p>
      )}

      <div className="mt-6 space-y-4">
        {filtered.map((b) => (
          <BookingCard
            key={b.id}
            booking={b}
            template={templates[b.status]}
            busy={mutation.isPending && mutation.variables?.id === b.id}
            onUpdate={(vars) => mutation.mutate({ id: b.id, ...vars })}
          />
        ))}
      </div>
    </section>
  );
}

function BookingCard({
  booking,
  template,
  busy,
  onUpdate,
}: {
  booking: BookingRow;
  template: string;
  busy: boolean;
  onUpdate: (vars: { status?: BookingStatus; whatsappSent?: boolean }) => void;
}) {
  const message = renderTemplate(template || DEFAULT_TEMPLATES[booking.status], booking);


  return (
    <article className="rounded-2xl border border-border bg-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-3">
            <h2 className="text-lg font-medium">{booking.customer_name}</h2>
            <span className={`rounded-full px-3 py-1 text-xs font-medium ${STATUS_STYLES[booking.status]}`}>
              {booking.status}
            </span>
            {booking.whatsapp_sent && (
              <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                <MessageCircle className="size-3" aria-hidden /> WhatsApp sent
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Ref <span className="font-medium text-primary">{booking.reference}</span> · {booking.phone}
          </p>
        </div>
        <div className="text-right">
          <p className="text-sm font-medium">{pkr(booking.amount_due)} paid</p>
          <p className="text-xs text-muted-foreground">of {pkr(booking.total_amount)} total</p>
        </div>
      </div>

      <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
        <div className="flex items-center gap-2">
          <CalendarDays className="size-4 text-primary" aria-hidden />
          <span>{booking.booking_date}</span>
        </div>
        <div className="flex items-center gap-2">
          <Clock className="size-4 text-primary" aria-hidden />
          <span>{booking.slot || "Flexible"}</span>
        </div>
        <div className="text-muted-foreground">Service: {booking.service_name}</div>
        <div className="text-muted-foreground">
          {booking.method_name} · {booking.plan}
          {booking.transaction_id ? ` · TID ${booking.transaction_id}` : ""}
        </div>
      </dl>

      <div className="mt-5 flex flex-wrap gap-2">
        <a
          href={waLink(message, booking.phone)}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => onUpdate({ whatsappSent: true })}
          className="inline-flex min-h-10 items-center gap-2 rounded-full bg-whatsapp px-4 text-sm font-medium text-whatsapp-foreground"
        >
          <MessageCircle className="size-4" aria-hidden />
          WhatsApp customer
        </a>
        {booking.status !== "confirmed" && (
          <button
            type="button"
            disabled={busy}
            onClick={() => onUpdate({ status: "confirmed" })}
            className="inline-flex min-h-10 items-center gap-2 rounded-full border border-primary px-4 text-sm font-medium transition-colors hover:bg-accent disabled:opacity-60"
          >
            <CheckCircle2 className="size-4" aria-hidden />
            Mark confirmed
          </button>
        )}
        {booking.status !== "pending" && (
          <button
            type="button"
            disabled={busy}
            onClick={() => onUpdate({ status: "pending" })}
            className="inline-flex min-h-10 items-center gap-2 rounded-full border border-border px-4 text-sm font-medium transition-colors hover:bg-accent disabled:opacity-60"
          >
            <Clock className="size-4" aria-hidden />
            Mark pending
          </button>
        )}
        {booking.status !== "cancelled" && (
          <button
            type="button"
            disabled={busy}
            onClick={() => onUpdate({ status: "cancelled" })}
            className="inline-flex min-h-10 items-center gap-2 rounded-full border border-border px-4 text-sm font-medium text-destructive transition-colors hover:bg-destructive/10 disabled:opacity-60"
          >
            <XCircle className="size-4" aria-hidden />
            Cancel
          </button>
        )}
      </div>
    </article>
  );
}
