import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import { authenticate, requireAdmin } from "../../middleware/auth.js";
import { createSupabaseClient } from "../../infrastructure/supabase.js";
import { asyncHandler, HttpError } from "../../shared/http.js";
import { bookingDateSchema, paymentPlanSchema, slotSchema, todayInPakistan } from "./rules.js";

export const bookingsRouter = Router();
const bookingInput = z.object({
  reference: z.string().regex(/^LB-[A-Z0-9]{5,12}$/i).optional(),
  customerName: z.string().trim().min(1).max(120),
  phone: z.string().trim().regex(/^[0-9+\s()-]{10,40}$/),
  serviceId: z.string().min(1).max(120),
  branchId: z.string().min(1).max(120),
  bookingDate: bookingDateSchema,
  slot: slotSchema,
  plan: paymentPlanSchema,
  methodId: z.enum(["easypaisa", "jazzcash", "bank", "cash"]),
  transactionId: z.string().trim().max(120).default(""),
}).strict();

const createLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: "draft-7", legacyHeaders: false });
bookingsRouter.post("/", createLimiter, asyncHandler(async (req, res) => {
  const input = bookingInput.parse(req.body);
  if (input.bookingDate < todayInPakistan()) throw new HttpError(400, "Choose today or a future date");
  const client = req.get("authorization")
    ? await resolveOptionalAuth(req)
    : createSupabaseClient();
  const { data, error } = await client.rpc("create_salon_booking", {
    p_reference: input.reference ?? null,
    p_customer_name: input.customerName,
    p_phone: input.phone,
    p_service_id: input.serviceId,
    p_branch_id: input.branchId,
    p_booking_date: input.bookingDate,
    p_slot: input.slot,
    p_plan: input.plan,
    p_method_id: input.methodId,
    p_transaction_id: input.transactionId || null,
  });
  if (error?.code === "23505") throw new HttpError(409, "That time slot or booking reference was just taken. Please choose another slot.");
  if (error?.code === "P0002") throw new HttpError(404, error.message);
  if (error?.code === "22023" || error?.code === "23514") throw new HttpError(400, error.message);
  if (error) throw new HttpError(400, "Unable to create booking");
  const created = Array.isArray(data) ? data[0] : data;
  res.status(201).json({ ok: true, ...created });
}));

async function resolveOptionalAuth(req: import("express").Request) {
  const token = req.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) throw new HttpError(401, "Invalid authorization header");
  const client = createSupabaseClient(token);
  const { data, error } = await client.auth.getUser(token);
  if (error || !data.user) throw new HttpError(401, "Invalid or expired session");
  return client;
}

bookingsRouter.get("/mine", authenticate, asyncHandler(async (req, res) => {
  const { data, error } = await req.supabase!.from("bookings")
    .select("id, reference, service_name, booking_date, slot, plan, method_name, amount_due, total_amount, status, branch_name, branch_address, created_at")
    .eq("customer_user_id", req.userId!).order("booking_date", { ascending: false }).limit(100);
  if (error) throw new HttpError(502, "Unable to load bookings");
  res.json({ data });
}));

bookingsRouter.get("/", authenticate, requireAdmin, asyncHandler(async (req, res) => {
  const { data, error } = await req.supabase!.from("bookings").select("*").order("created_at", { ascending: false }).limit(500);
  if (error) throw new HttpError(502, "Unable to load bookings");
  res.json({ data });
}));

bookingsRouter.patch("/:id", authenticate, requireAdmin, asyncHandler(async (req, res) => {
  const patch = z.object({ status: z.enum(["pending", "confirmed", "cancelled"]).optional(), whatsappSent: z.boolean().optional(), notes: z.string().max(2000).optional() }).strict().parse(req.body);
  const { error } = await req.supabase!.from("bookings").update({
    ...(patch.status ? { status: patch.status } : {}),
    ...(patch.whatsappSent !== undefined ? { whatsapp_sent: patch.whatsappSent } : {}),
    ...(patch.notes !== undefined ? { notes: patch.notes } : {}),
  }).eq("id", req.params.id);
  if (error) throw new HttpError(400, "Unable to update booking");
  res.json({ ok: true });
}));

bookingsRouter.delete("/:id", authenticate, requireAdmin, asyncHandler(async (req, res) => {
  const id = req.params.id;
  if (typeof id !== "string") throw new HttpError(400, "Invalid booking id");
  const { error } = await req.supabase!.from("bookings").delete().eq("id", id);
  if (error) throw new HttpError(400, "Unable to delete booking");
  res.status(204).end();
}));
