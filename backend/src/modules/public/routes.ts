import { Router } from "express";
import { createSupabaseClient } from "../../infrastructure/supabase.js";
import { asyncHandler, HttpError } from "../../shared/http.js";
import { bookingDateSchema, todayInPakistan } from "../bookings/rules.js";
import { z } from "zod";

export const publicRouter = Router();
const tables = ["services", "branches", "bridal_packages", "salon_events"] as const;

for (const table of tables) {
  publicRouter.get(`/${table.replaceAll("_", "-")}`, asyncHandler(async (_req, res) => {
    let query = createSupabaseClient().from(table).select("*").eq("is_active", true);
    query = table === "salon_events"
      ? query.order("starts_at", { ascending: true })
      : query.order("sort_order", { ascending: true });
    const { data, error } = await query;
    if (error) throw new HttpError(502, "Unable to load public data");
    res.json({ data });
  }));
}

publicRouter.get("/availability", asyncHandler(async (req, res) => {
  const { date, branchId } = z.object({
    date: bookingDateSchema,
    branchId: z.string().min(1).max(120),
  }).parse(req.query);
  if (date < todayInPakistan()) throw new HttpError(400, "Choose today or a future date");

  const client = createSupabaseClient();
  const { data, error } = await client.rpc("get_salon_booking_availability", {
    p_booking_date: date,
    p_branch_id: branchId,
  });
  if (error?.code === "P0002") throw new HttpError(404, error.message);
  if (error) throw new HttpError(502, "Unable to load availability");
  const slots = Array.isArray(data) ? data : [];
  const configured = slots.map((row: { slot: string; is_booked: boolean }) => ({
    time: row.slot,
    available: !row.is_booked,
  }));
  res.json({ date, branchId, slots: configured });
}));
