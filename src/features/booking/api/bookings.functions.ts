import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/infrastructure/supabase/auth-middleware";

export type BookingStatus = "pending" | "confirmed" | "completed" | "cancelled";
export type BookingRow = {
  id: string;
  reference: string;
  customer_user_id?: string | null;
  customer_name: string;
  phone: string;
  service_id: string;
  service_name: string;
  booking_date: string;
  slot: string;
  plan: string;
  method_name: string;
  amount_due: number;
  total_amount: number;
  status: BookingStatus;
  branch_name: string | null;
  branch_address: string | null;
  branch_phone: string | null;
  whatsapp_sent: boolean;
  notes: string | null;
  created_at: string;
  slot_confirmed_at?: string | null;
  payment_status?: string;
  proof_image_url?: string | null;
  proof_captured_at?: string | null;
  cancellation_reason?: string | null;
  cancelled_at?: string | null;
  alternate_options?: {
    branch_id: string;
    branch_name: string;
    booking_date: string;
    slot: string;
  }[];
  refund_amount?: number;
  refund_status?: string;
  refund_reason?: string | null;
  refund_reference?: string | null;
  refunded_at?: string | null;
};
const apiBase =
  import.meta.env.VITE_API_BASE_URL ||
  process.env["API_BASE_URL"] ||
  process.env["VITE_API_BASE_URL"] ||
  "http://localhost:4000";
const defaultTenantSlug =
  import.meta.env.VITE_TENANT_SLUG || process.env["VITE_TENANT_SLUG"] || "lush-beauty-salon";
async function callApi<T>(
  path: string,
  token?: string,
  init: RequestInit = {},
  tenantSlug = defaultTenantSlug,
): Promise<T> {
  const response = await fetch(`${apiBase}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      "x-salon-slug": tenantSlug,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init.headers,
    },
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.error || `API request failed (${response.status})`);
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export type NewBookingInput = {
  reference: string;
  customerName: string;
  phone: string;
  serviceId: string;
  offerId?: string | null;
  branchId: string;
  serviceName: string;
  bookingDate: string;
  slot: string;
  plan: string;
  methodId: string;
  methodName: string;
  transactionId: string;
  amountDue: number;
  totalAmount: number;
  branchName?: string;
  branchAddress?: string;
  branchPhone?: string;
  tenantSlug?: string;
};

function validateNewBooking(input: NewBookingInput) {
  if (!input.reference || !input.customerName.trim() || !input.phone.trim()) {
    throw new Error("Missing booking details");
  }

  return input;
}

export const createBooking = createServerFn({ method: "POST" })
  .inputValidator(validateNewBooking)
  .handler(async ({ data }) => {
    const result = await callApi<{
      reference: string;
      total_amount: number;
      amount_due: number;
      discount_amount: number;
    }>(
      "/api/bookings",
      undefined,
      {
        method: "POST",
        body: JSON.stringify({
          reference: data.reference,
          customerName: data.customerName,
          phone: data.phone,
          serviceId: data.serviceId,
          offerId: data.offerId ?? null,
          branchId: data.branchId,
          bookingDate: data.bookingDate,
          slot: data.slot,
          plan: data.plan,
          methodId: data.methodId,
          transactionId: data.transactionId,
        }),
      },
      data.tenantSlug,
    );
    return {
      ok: true as const,
      reference: result.reference,
      totalAmount: result.total_amount,
      amountDue: result.amount_due,
      discountAmount: result.discount_amount,
    };
  });

export const createCustomerBooking = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(validateNewBooking)
  .handler(async ({ data, context }) => {
    const result = await callApi<{
      reference: string;
      total_amount: number;
      amount_due: number;
      discount_amount: number;
    }>(
      "/api/bookings",
      context.accessToken,
      {
        method: "POST",
        body: JSON.stringify({
          reference: data.reference,
          customerName: data.customerName,
          phone: data.phone,
          serviceId: data.serviceId,
          offerId: data.offerId ?? null,
          branchId: data.branchId,
          bookingDate: data.bookingDate,
          slot: data.slot,
          plan: data.plan,
          methodId: data.methodId,
          transactionId: data.transactionId,
        }),
      },
      data.tenantSlug,
    );
    return {
      ok: true as const,
      reference: result.reference,
      totalAmount: result.total_amount,
      amountDue: result.amount_due,
      discountAmount: result.discount_amount,
    };
  });

export const getIsAdmin = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { tenantSlug: string }) => input)
  .handler(async ({ data: input, context }) => {
    const data = await callApi<{
      data: { role: string; status: string; tenant: { slug: string } | null }[];
    }>("/api/auth/salons/mine", context.accessToken, {}, input.tenantSlug);
    const isAdmin = data.data.some(
      (membership) =>
        membership.status === "active" &&
        membership.tenant?.slug === input.tenantSlug &&
        (membership.role === "owner" || membership.role === "admin"),
    );
    return { isAdmin, userId: context.userId };
  });

export const listBookings = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { tenantSlug: string }) => input)
  .handler(async ({ data: input, context }) => {
    try {
      const { data } = await callApi<{ data: BookingRow[] }>(
        "/api/bookings",
        context.accessToken,
        {},
        input.tenantSlug,
      );
      return { bookings: data, error: null as string | null };
    } catch (error) {
      return { bookings: [] as BookingRow[], error: (error as Error).message };
    }
  });

export const listCustomerBookings = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { tenantSlug: string }) => input)
  .handler(async ({ data: input, context }) => {
    try {
      const { data } = await callApi<{ data: BookingRow[] }>(
        "/api/bookings/mine",
        context.accessToken,
        {},
        input.tenantSlug,
      );
      return { bookings: data, error: null };
    } catch (error) {
      return { bookings: [], error: (error as Error).message || "Unable to load your bookings." };
    }
  });

export const updateBooking = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (input: {
      id: string;
      status?: BookingStatus;
      whatsappSent?: boolean;
      notes?: string;
      cancellationReason?: string;
      refundReference?: string;
      paymentStatus?: "verified";
      proofImageUrl?: string;
      tenantSlug: string;
    }) => input,
  )
  .handler(async ({ data, context }) => {
    try {
      await callApi(
        `/api/bookings/${encodeURIComponent(data.id)}`,
        context.accessToken,
        {
          method: "PATCH",
          body: JSON.stringify({
            status: data.status,
            whatsappSent: data.whatsappSent,
            notes: data.notes,
            cancellationReason: data.cancellationReason,
            refundReference: data.refundReference,
            paymentStatus: data.paymentStatus,
            proofImageUrl: data.proofImageUrl,
          }),
        },
        data.tenantSlug,
      );
      return { ok: true as const, error: null };
    } catch (error) {
      return { ok: false as const, error: (error as Error).message };
    }
  });
