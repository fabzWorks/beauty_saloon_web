
import { createServerFn } from "@tanstack/react-start";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { requireSupabaseAuth } from "@/infrastructure/supabase/auth-middleware";
import type { Database } from "@/infrastructure/supabase/types";

export type BookingRow = Database["public"]["Tables"]["bookings"]["Row"];
export type BookingStatus = Database["public"]["Enums"]["booking_status"];

export type NewBookingInput = {
  reference: string;
  customerName: string;
  phone: string;
  serviceId: string;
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
};

function validateNewBooking(input: NewBookingInput) {
  if (!input.reference || !input.customerName.trim() || !input.phone.trim()) {
    throw new Error("Missing booking details");
  }

  return input;
}

function publicClient() {
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;

  return createClient<Database>(
    process.env["SUPABASE_URL"]!,
    key,
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
      global: {
        fetch: (input, init) => {
          const h = new Headers(init?.headers);

          if (
            key.startsWith("sb_") &&
            h.get("Authorization") === `Bearer ${key}`
          ) {
            h.delete("Authorization");
          }

          h.set("apikey", key);

          return fetch(input, {
            ...init,
            headers: h,
          });
        },
      },
    },
  );
}

function bookingPayload(
  data: NewBookingInput,
  customerUserId?: string,
): Database["public"]["Tables"]["bookings"]["Insert"] {
  return {
    reference: data.reference,
    customer_name: data.customerName.slice(0, 120),
    phone: data.phone.slice(0, 40),
    service_id: data.serviceId,
    service_name: data.serviceName,
    booking_date: data.bookingDate,
    slot: data.slot,
    plan: data.plan,
    method_id: data.methodId,
    method_name: data.methodName,
    transaction_id: data.transactionId || null,
    amount_due: data.amountDue,
    total_amount: data.totalAmount,
    branch_name: data.branchName || null,
    branch_address: data.branchAddress || null,
    branch_phone: data.branchPhone || null,
    ...(customerUserId ? { customer_user_id: customerUserId } : {}),
  };
}

async function persistBooking(
  supabase: SupabaseClient<Database>,
  data: NewBookingInput,
  customerUserId?: string,
) {
  const { error } = await supabase
    .from("bookings")
    .insert(bookingPayload(data, customerUserId));

  if (error) {
    console.error("createBooking failed", error.message);
    return { ok: false as const };
  }

  return { ok: true as const, reference: data.reference };
}

export const createBooking = createServerFn({ method: "POST" })
  .inputValidator(validateNewBooking)
  .handler(async ({ data }) => {
    return persistBooking(publicClient(), data);
  });

export const createCustomerBooking = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(validateNewBooking)
  .handler(async ({ data, context }) =>
    persistBooking(context.supabase, data, context.userId),
  );

export const getIsAdmin = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });

    return {
      isAdmin: Boolean(data),
      userId: context.userId,
    };
  });

export const listBookings = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("bookings")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(500);

    if (error) {
      return {
        bookings: [] as BookingRow[],
        error: error.message,
      };
    }

    return {
      bookings: (data ?? []) as BookingRow[],
      error: null as string | null,
    };
  });

export const listCustomerBookings = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("bookings")
      .select(
        "id, reference, service_name, booking_date, slot, plan, method_name, amount_due, total_amount, status, branch_name, branch_address, created_at",
      )
      .eq("customer_user_id", context.userId)
      .order("booking_date", { ascending: false })
      .limit(100);

    if (error) {
      console.error("listCustomerBookings failed", error.message);
      return { bookings: [], error: "Unable to load your bookings." };
    }

    return { bookings: data ?? [], error: null };
  });

export const updateBooking = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (input: {
      id: string;
      status?: BookingStatus;
      whatsappSent?: boolean;
      notes?: string;
    }) => input,
  )
  .handler(async ({ data, context }) => {
    const patch: Database["public"]["Tables"]["bookings"]["Update"] = {};

    if (data.status) {
      patch.status = data.status;
    }

    if (typeof data.whatsappSent === "boolean") {
      patch.whatsapp_sent = data.whatsappSent;
    }

    if (typeof data.notes === "string") {
      patch.notes = data.notes;
    }

    const { error } = await context.supabase
      .from("bookings")
      .update(patch)
      .eq("id", data.id);

    if (error) {
      return {
        ok: false as const,
        error: error.message,
      };
    }

    return {
      ok: true as const,
      error: null,
    };
  });
