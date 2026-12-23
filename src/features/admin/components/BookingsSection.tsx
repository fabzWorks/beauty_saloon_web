import { useEffect, type Dispatch, type SetStateAction } from "react";
import {
  CalendarDays,
  CheckCircle2,
  Clock,
  Download,
  MessageCircle,
  MessageSquareText,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  XCircle,
} from "lucide-react";
import type { BookingRow, BookingStatus } from "@/features/booking/api/bookings.functions";
import { updateBooking } from "@/features/booking/api/bookings.functions";
import { pkr } from "@/features/booking/model/payments";
import {
  DEFAULT_TEMPLATES,
  TEMPLATE_TOKENS,
  renderTemplate,
} from "@/features/admin/model/wa-templates";
import { waLink } from "@/features/salon/model/config";
import { SalonLoader } from "@/shared/components/SalonLoader";
import type { UseMutationResult } from "@tanstack/react-query";
import { apiRequest } from "@/infrastructure/api/client";
import { SalonImageUpload } from "@/shared/components/SalonImageUpload";
import { getActiveTenantSlug } from "@/infrastructure/api/client";

type BookingUpdateVariables = { id: string; status?: BookingStatus; whatsappSent?: boolean; cancellationReason?:string;refundReference?:string;paymentStatus?:"verified";proofImageUrl?:string };
type BookingMutation = UseMutationResult<
  Awaited<ReturnType<typeof updateBooking>>,
  Error,
  BookingUpdateVariables,
  unknown
>;
const STATUS_STYLES: Record<BookingStatus, string> = {
  pending: "bg-amber-500/15 text-amber-700 dark:text-amber-400",
  confirmed: "bg-whatsapp/15 text-whatsapp",
  completed: "bg-primary/15 text-primary",
  cancelled: "bg-destructive/15 text-destructive",
};

export function BookingsSection({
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
  setTemplates: Dispatch<SetStateAction<Record<BookingStatus, string>>>;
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

    const element = document.getElementById(`booking-${selectedBookingId}`);

    element?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  }, [selectedBookingId, loading, bookings]);

  return (
    <div className="mx-auto max-w-[1400px]">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-[#9A8B70]">Management</p>
          <h1 className="mt-1 text-3xl font-semibold text-[#29483D]">Bookings</h1>
          <p className="mt-2 text-sm text-[#89938C]">Review and manage customer appointments.</p>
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
            {fetching ? (
              <SalonLoader variant="inline" message="Refreshing bookings" />
            ) : (
              <RefreshCw className="size-4" />
            )}
            Refresh
          </button>
        </div>
      </div>

      <div className="mt-7 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {(["all", "pending", "confirmed", "cancelled"] as const).map((key) => (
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
            <p className="mt-2 text-2xl font-semibold text-[#29483D]">{counts[key]}</p>
          </button>
        ))}
      </div>

      <div className="mt-6 flex items-center gap-3 rounded-xl border border-[#E9EDE8] bg-white px-4">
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
            className="min-h-10 rounded-full border border-[#E9EDE8] bg-white px-4"
          />
        </label>

        <label className="flex items-center gap-2">
          <span className="text-[#89938C]">To</span>
          <input
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className="min-h-10 rounded-full border border-[#E9EDE8] bg-white px-4"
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
        <div className="mt-6 rounded-2xl border border-[#E9EDE8] bg-white p-5 md:p-6">
          <h2 className="text-lg font-semibold text-[#29483D]">WhatsApp Message Templates</h2>

          <p className="mt-1 text-xs text-[#89938C]">
            Available tokens: {TEMPLATE_TOKENS.join(" ")}
          </p>

          <div className="mt-4 grid gap-4 md:grid-cols-3">
            {(["pending", "confirmed", "cancelled"] as const).map((status) => (
              <label key={status} className="block text-sm">
                <span className="capitalize text-[#68766D]">{status}</span>
                <textarea
                  value={templates[status]}
                  onChange={(e) =>
                    setTemplates((t) => ({
                      ...t,
                      [status]: e.target.value,
                    }))
                  }
                  rows={6}
                  className="mt-2 w-full rounded-xl border border-[#E9EDE8] bg-[#FAFBF9] p-3 text-sm outline-none focus:border-[#29483D]"
                />
              </label>
            ))}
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

            {savedAt && <span className="text-xs text-[#89938C]">Saved at {savedAt}</span>}
          </div>
        </div>
      )}

      {loading ? (
        <SalonLoader message="Loading bookings" />
      ) : bookings.length === 0 ? (
        <div className="mt-7 rounded-2xl border border-[#E9EDE8] bg-white py-16 text-center">
          <CalendarDays className="mx-auto size-9 text-[#A5B0A8]" />
          <p className="mt-3 font-medium text-[#29483D]">No bookings found</p>
          <p className="mt-1 text-sm text-[#89938C]">Try changing your search or filters.</p>
        </div>
      ) : (
        <div className="mt-7 space-y-4">
          {bookings.map((booking) => (
            <BookingCard
              key={booking.id}
              booking={booking}
              template={templates[booking.status]}
              selected={booking.id === selectedBookingId}
              busy={mutation.isPending && mutation.variables?.id === booking.id}
              onUpdate={(vars) => mutation.mutate({ id: booking.id, ...vars })}
              onRefresh={onRefresh}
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
  onRefresh,
}: {
  booking: BookingRow;
  template: string;
  busy: boolean;
  selected: boolean;
  onUpdate: (vars: { status?: BookingStatus; whatsappSent?: boolean; cancellationReason?:string;refundReference?:string;paymentStatus?:"verified";proofImageUrl?:string }) => void;
  onRefresh:()=>void;
}) {
  const message = renderTemplate(template || DEFAULT_TEMPLATES[booking.status], booking);
  const cancelWithReason=()=>{const reason=window.prompt("Required cancellation reason");if(reason?.trim()) onUpdate({status:"cancelled",cancellationReason:reason.trim()});};
  const propose=async(type:"product"|"staff")=>{const suggested=window.prompt(`Suggested ${type} replacement`);if(!suggested?.trim()) return;const original=type==="staff"?"Assigned staff member":"Selected product";try{await apiRequest(`/api/admin/bookings/${encodeURIComponent(booking.id)}/substitutions`,{method:"POST",body:JSON.stringify({substitutionType:type,originalLabel:original,suggestedLabel:suggested.trim(),reason:"Please approve this option before your appointment."})});window.alert("Option sent to the customer for approval.");}catch(error){window.alert((error as Error).message);}};

  return (
    <article
      id={`booking-${booking.id}`}
      className={`rounded-2xl border bg-white p-5 shadow-sm transition md:p-6 ${
        selected ? "border-[#29483D] ring-2 ring-[#29483D]/30" : "border-[#E9EDE8]"
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-lg font-semibold text-[#29483D]">{booking.customer_name}</h2>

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
            Ref <span className="font-medium text-[#29483D]">{booking.reference}</span>
            {" · "}
            {booking.phone}
          </p>
        </div>

        <div className="text-right">
          <p className="text-sm font-semibold text-[#29483D]">{pkr(booking.amount_due)} paid</p>
          <p className="text-xs text-[#89938C]">of {pkr(booking.total_amount)} total</p>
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

        <div className="text-[#68766D]">Service: {booking.service_name}</div>

        <div className="text-[#68766D]">
          {booking.method_name} · {booking.plan}
          {booking.transaction_id ? ` · TID ${booking.transaction_id}` : ""}
        </div>
      </dl>

      <div className="mt-5 flex flex-wrap gap-2 border-t border-[#EEF0EC] pt-4">
        <a
          href={waLink(message, booking.phone)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-10 items-center gap-2 rounded-full bg-[#25D366] px-4 text-sm font-medium text-white hover:bg-[#1EBA59]"
        >
          <MessageCircle className="size-4" />
          WhatsApp customer
        </a>

        {booking.status === "pending" && (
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

        {booking.status === "confirmed" && (
          <button
            type="button"
            disabled={busy}
            onClick={() => onUpdate({ status: "completed" })}
            className="inline-flex min-h-10 items-center gap-2 rounded-full border border-[#E9EDE8] px-4 text-sm font-medium hover:bg-[#F5F7F4] disabled:opacity-60"
          >
            <Clock className="size-4" />
            Mark completed
          </button>
        )}

        {booking.status !== "cancelled" && (
          <button
            type="button"
            disabled={busy}
            onClick={cancelWithReason}
            className="inline-flex min-h-10 items-center gap-2 rounded-full border border-red-100 px-4 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-60"
          >
            <XCircle className="size-4" />
            Cancel
          </button>
        )}
        {booking.status === "confirmed" && <button type="button" disabled={busy} onClick={()=>onUpdate({paymentStatus:"verified"})} className="inline-flex min-h-10 items-center gap-2 rounded-full border border-[#D5E7D9] px-4 text-sm font-medium text-[#267447]">Mark payment verified</button>}
        {booking.refund_status === "pending" && <button type="button" disabled={busy} onClick={()=>{const reference=window.prompt("Required payment provider refund reference");if(reference?.trim()) onUpdate({refundReference:reference.trim()});}} className="inline-flex min-h-10 items-center gap-2 rounded-full border border-amber-200 px-4 text-sm font-medium text-amber-700">Mark refunded</button>}
        {booking.status === "confirmed" && !booking.whatsapp_sent && <a href={waLink(message,booking.phone)} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-10 items-center gap-2 rounded-full border border-[#25D366] px-4 text-sm font-medium text-[#1EBA59]">Send WhatsApp fallback</a>}
        {booking.status === "confirmed" && !booking.whatsapp_sent && <button type="button" onClick={async()=>{try{await apiRequest(`/api/bookings/${encodeURIComponent(booking.id)}/whatsapp/retry`,{method:"POST"});onRefresh();}catch(error){window.alert((error as Error).message);}}} className="inline-flex min-h-10 items-center gap-2 rounded-full border px-4 text-sm">Retry API WhatsApp</button>}
        {booking.status === "pending" && <><button type="button" onClick={()=>void propose("staff")} className="rounded-full border px-4 text-sm">Suggest staff</button><button type="button" onClick={()=>void propose("product")} className="rounded-full border px-4 text-sm">Suggest product</button></>}
        {booking.payment_status && <span className="self-center text-xs">Payment: {booking.payment_status}{booking.refund_status === "pending" ? ` · Refund Rs. ${pkr(booking.refund_amount??0)} pending` : ""}</span>}
        {(booking.status === "confirmed" || booking.status === "completed") && <div className="min-w-60"><SalonImageUpload tenantSlug={getActiveTenantSlug()} folder="bookings" value={booking.proof_image_url??""} label="Timestamped handover proof" onChange={proofImageUrl=>proofImageUrl&&onUpdate({proofImageUrl})}/></div>}

        {busy && (
          <span className="inline-flex items-center gap-2 text-xs text-[#89938C]">
            <SalonLoader variant="inline" message="Updating booking" />
            Updating...
          </span>
        )}
      </div>
    </article>
  );
}
