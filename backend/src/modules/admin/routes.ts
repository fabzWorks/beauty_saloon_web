import { Router } from "express";
import { authenticate, requireAdmin } from "../../middleware/auth.js";
import { asyncHandler, HttpError } from "../../shared/http.js";
import type { Request } from "express";
import { z } from "zod";

export const adminRouter = Router();
adminRouter.use(authenticate, requireAdmin);

adminRouter.get("/settings", asyncHandler(async (req, res) => {
  const { data, error } = await req.supabase!.from("salon_settings").select("*").order("id").limit(1).maybeSingle();
  if (error) throw new HttpError(502, "Unable to load settings");
  res.json({ data });
}));

adminRouter.put("/settings", asyncHandler(async (req, res) => {
  if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) throw new HttpError(400, "Settings must be an object");
  const { data, error } = await req.supabase!.from("salon_settings").upsert({ id: 1, settings: req.body }, { onConflict: "id" }).select().single();
  if (error) throw new HttpError(400, "Unable to save settings");
  res.json({ data });
}));

adminRouter.get("/customers", asyncHandler(async (req, res) => {
  const { data, error } = await req.supabase!.from("customers").select("*").order("created_at", { ascending: false }).limit(500);
  if (error) throw new HttpError(502, "Unable to load customers");
  res.json({ data });
}));

const customerInput = z.object({ name: z.string().trim().min(1).max(120), phone: z.string().trim().min(1).max(40), notes: z.string().max(2000).nullable().optional() }).strict();
adminRouter.post("/customers", asyncHandler(async (req, res) => {
  const { data, error } = await req.supabase!.from("customers").insert(customerInput.parse(req.body)).select().single();
  if (error) throw new HttpError(400, "Unable to create customer");
  res.status(201).json({ data });
}));
adminRouter.patch("/customers/:id", asyncHandler(async (req, res) => {
  const { data, error } = await req.supabase!.from("customers").update(customerInput.partial().parse(req.body)).eq("id", idFrom(req)).select().maybeSingle();
  if (error) throw new HttpError(400, "Unable to update customer");
  if (!data) throw new HttpError(404, "Customer not found");
  res.json({ data });
}));
adminRouter.delete("/customers/:id", asyncHandler(async (req, res) => {
  const { error } = await req.supabase!.from("customers").delete().eq("id", idFrom(req));
  if (error) throw new HttpError(400, "Unable to delete customer");
  res.status(204).end();
}));

adminRouter.get("/notifications", asyncHandler(async (req, res) => {
  const { data, error } = await req.supabase!.from("notifications").select("*").order("created_at", { ascending: false }).limit(50);
  if (error) throw new HttpError(502, "Unable to load notifications");
  res.json({ data });
}));

adminRouter.patch("/notifications/:id/read", asyncHandler(async (req, res) => {
  const { error } = await req.supabase!.from("notifications").update({ is_read: true }).eq("id", req.params.id);
  if (error) throw new HttpError(400, "Unable to update notification");
  res.json({ ok: true });
}));
adminRouter.patch("/notifications/read-all", asyncHandler(async (req, res) => {
  const { error } = await req.supabase!.from("notifications").update({ is_read: true }).eq("is_read", false);
  if (error) throw new HttpError(400, "Unable to update notifications");
  res.json({ ok: true });
}));

const expenseFields = {
  title: z.string().trim().min(1).max(200),
  category: z.string().trim().min(1).max(100),
  amount: z.number().positive(),
  expense_date: z.string().date(),
  branch_id: z.string().nullable(),
  payment_method: z.string().trim().min(1).max(100),
  description: z.string().max(4000),
};
const newExpense = z.object(expenseFields).strict();
const expenseUpdate = z.object(expenseFields).partial().strict();

adminRouter.get("/expenses", asyncHandler(async (req, res) => {
  const { data, error } = await req.supabase!.from("salon_expenses").select("*")
    .order("expense_date", { ascending: false });
  if (error) throw new HttpError(502, "Unable to load expenses");
  res.json({ data });
}));

adminRouter.post("/expenses", asyncHandler(async (req, res) => {
  const input = newExpense.parse(req.body);
  const { data, error } = await req.supabase!.from("salon_expenses")
    .insert({ ...input, created_by: req.userId! }).select().single();
  if (error) throw new HttpError(400, "Unable to create expense");
  res.status(201).json({ data });
}));

adminRouter.patch("/expenses/:id", asyncHandler(async (req, res) => {
  const input = expenseUpdate.parse(req.body);
  if (!Object.keys(input).length) throw new HttpError(400, "Provide at least one expense field to update");
  const { data, error } = await req.supabase!.from("salon_expenses")
    .update(input).eq("id", idFrom(req)).select().maybeSingle();
  if (error) throw new HttpError(400, "Unable to update expense");
  if (!data) throw new HttpError(404, "Expense not found");
  res.json({ data });
}));

adminRouter.delete("/expenses/:id", asyncHandler(async (req, res) => {
  const { error } = await req.supabase!.from("salon_expenses").delete().eq("id", idFrom(req));
  if (error) throw new HttpError(400, "Unable to delete expense");
  res.status(204).end();
}));

const resources = new Map([
  ["services", "services"], ["branches", "branches"], ["bridal-packages", "bridal_packages"],
  ["salon-events", "salon_events"], ["event-branches", "event_branches"],
]);
const text = (max = 5000) => z.string().max(max);
const nullableText = (max = 5000) => text(max).nullable();
const serviceFields = {
  category: z.string().trim().min(1).max(120), category_note: nullableText(1000).optional(),
  name: z.string().trim().min(1).max(160), price: z.string().trim().min(1).max(80),
  amount: z.number().int().nonnegative(), duration: z.string().trim().min(1).max(80),
  image_key: nullableText(500).optional(), summary: text(4000), includes: z.array(text(500)),
  is_active: z.boolean(), sort_order: z.number().int().optional(),
};
const branchFields = {
  name: z.string().trim().min(1).max(160), address: z.string().trim().min(1).max(1000),
  phone: z.string().trim().min(1).max(80), phone_href: nullableText(200).optional(),
  map_directions: nullableText(2000).optional(), whatsapp: nullableText(80).optional(),
  email: z.union([z.string().email(), z.literal("")]).nullable().optional(),
  hours: nullableText(200).optional(), map_embed: nullableText(2000).optional(),
  is_active: z.boolean(), sort_order: z.number().int().optional(),
};
const packageFields = {
  title: z.string().trim().min(1).max(200), category: text(120), description: text(4000),
  image_url: text(2000), price: z.number().nonnegative(), discounted_price: z.number().nonnegative().nullable(),
  included_services: z.array(text(500)), duration: text(100),
  offer_start_date: z.string().date().nullable(), offer_expiry_date: z.string().date().nullable(),
  is_active: z.boolean(), is_featured: z.boolean(), sort_order: z.number().int().optional(),
};
const eventFields = {
  title: z.string().trim().min(1).max(200), description: text(4000), image_url: text(2000),
  starts_at: z.string().datetime({ offset: true }), ends_at: z.string().datetime({ offset: true }).nullable(),
  location: z.string().trim().min(1).max(500), is_free: z.boolean(),
  ticket_price: z.number().nonnegative().nullable(), registration_deadline: z.string().datetime({ offset: true }).nullable(),
  registration_url: text(2000), whatsapp_phone: text(80), is_active: z.boolean(),
};
const eventBranchFields = {
  event_id: z.string().uuid(), branch_id: z.string().min(1).max(120),
};
const resourceSchemas: Record<string, { create: z.ZodType; update: z.ZodType }> = {
  services: {
    create: z.object({ id: z.string().min(1).max(120), ...serviceFields }).strict(),
    update: z.object(serviceFields).partial().strict(),
  },
  branches: {
    create: z.object({ id: z.string().min(1).max(120), ...branchFields }).strict(),
    update: z.object(branchFields).partial().strict(),
  },
  bridal_packages: {
    create: z.object(packageFields).strict(),
    update: z.object(packageFields).partial().strict(),
  },
  salon_events: {
    create: z.object(eventFields).strict(),
    update: z.object(eventFields).partial().strict(),
  },
  event_branches: {
    create: z.union([z.object(eventBranchFields).strict(), z.array(z.object(eventBranchFields).strict()).min(1).max(100)]),
    update: z.object(eventBranchFields).partial().strict(),
  },
};
const resourceFrom = (req: Request) => {
  const value = req.params.resource;
  const resource = typeof value === "string" ? resources.get(value) : undefined;
  if (!resource) throw new HttpError(404, "Admin resource not found");
  return resource;
};
const idFrom = (req: Request) => {
  const value = req.params.id;
  if (typeof value !== "string") throw new HttpError(400, "Invalid resource id");
  return value;
};

adminRouter.get("/:resource", asyncHandler(async (req, res) => {
  const resource = resourceFrom(req);
  let query = req.supabase!.from(resource).select("*").limit(500);
  if (["services", "branches", "bridal_packages"].includes(resource)) {
    query = query.order("sort_order", { ascending: true });
  } else if (resource === "salon_events") {
    query = query.order("starts_at", { ascending: true });
  }
  const { data, error } = await query;
  if (error) throw new HttpError(502, "Unable to load resource");
  res.json({ data });
}));

adminRouter.post("/:resource", asyncHandler(async (req, res) => {
  const resource = resourceFrom(req);
  const input = resourceSchemas[resource]!.create.parse(req.body);
  const query = req.supabase!.from(resource).insert(input).select();
  const result = Array.isArray(input) ? await query : await query.single();
  const { data, error } = result;
  if (error) throw new HttpError(400, "Unable to create resource");
  res.status(201).json({ data });
}));

adminRouter.patch("/:resource/:id", asyncHandler(async (req, res) => {
  const resource = resourceFrom(req);
  const input = resourceSchemas[resource]!.update.parse(req.body);
  if (!Object.keys(input as object).length) throw new HttpError(400, "Provide at least one field to update");
  const { data, error } = await req.supabase!.from(resource).update(input).eq("id", idFrom(req)).select().maybeSingle();
  if (error) throw new HttpError(400, "Unable to update resource");
  if (!data) throw new HttpError(404, "Resource not found");
  res.json({ data });
}));

adminRouter.delete("/event-branches", asyncHandler(async (req, res) => {
  const eventId = req.query["eventId"];
  if (typeof eventId !== "string" || !z.string().uuid().safeParse(eventId).success) {
    throw new HttpError(400, "A valid eventId query parameter is required");
  }
  const { error } = await req.supabase!.from("event_branches").delete().eq("event_id", eventId);
  if (error) throw new HttpError(400, "Unable to remove event branch assignments");
  res.status(204).end();
}));

adminRouter.delete("/:resource/:id", asyncHandler(async (req, res) => {
  const resource = resourceFrom(req);
  const { error } = await req.supabase!.from(resource).delete().eq("id", idFrom(req));
  if (error) throw new HttpError(400, "Unable to delete resource");
  res.status(204).end();
}));
