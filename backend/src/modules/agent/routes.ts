import { randomUUID } from "node:crypto";
import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import { createSupabaseClient } from "../../infrastructure/supabase.js";
import { asyncHandler, HttpError } from "../../shared/http.js";
import { todayInPakistan } from "../bookings/rules.js";

export const agentRouter = Router();
const stateSchema = z
  .object({
    serviceId: z.string().optional(),
    branchId: z.string().optional(),
    bookingDate: z.string().date().optional(),
    slot: z.string().optional(),
    customerName: z.string().optional(),
    phone: z.string().optional(),
    plan: z.enum(["advance50", "full", "onplace"]).optional(),
    methodId: z.enum(["easypaisa", "jazzcash", "bank", "cash"]).optional(),
    transactionId: z.string().optional(),
    awaitingConfirmation: z.boolean().optional(),
    reference: z.string().optional(),
  })
  .strict();
type AgentState = z.infer<typeof stateSchema>;
type Choice = { value: string; label: string; detail?: string };
type AgentReply = {
  reply: string;
  state: AgentState;
  choices?: Choice[];
  booking?: Record<string, unknown>;
};

const requestSchema = z
  .object({
    message: z.string().trim().min(1).max(1000),
    state: stateSchema.optional(),
  })
  .strict();
const chatLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 45,
  standardHeaders: "draft-7",
  legacyHeaders: false,
});

agentRouter.post(
  "/chat",
  chatLimiter,
  asyncHandler(async (req, res) => {
    const { message, state: suppliedState = {} } = requestSchema.parse(req.body);
    const client = await getRequestClient(req.get("authorization"));
    const result = await respond(client, message, suppliedState);
    res.json(result);
  }),
);

async function getRequestClient(authorization?: string) {
  const token = authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return createSupabaseClient();
  const client = createSupabaseClient(token);
  const { error } = await client.auth.getUser(token);
  if (error)
    throw new HttpError(401, "Your session has expired. Sign in again or continue as a guest.");
  return client;
}

async function respond(
  client: ReturnType<typeof createSupabaseClient>,
  message: string,
  state: AgentState,
): Promise<AgentReply> {
  const text = message.trim();
  if (/^(restart|start over|reset|cancel)$/i.test(text)) {
    return say(
      "No problem. Let’s start a fresh booking. Which service would you like?",
      {},
      await serviceChoices(client),
    );
  }

  if (state.awaitingConfirmation) {
    if (/^(yes|confirm|confirm booking|book it|go ahead)$/i.test(text))
      return createBooking(client, state);
    if (/^(no|cancel|change|not now)$/i.test(text)) {
      return say(
        "Booking not placed. Your details were cleared. Which service would you like?",
        {},
        await serviceChoices(client),
      );
    }
    return say("Would you like me to place this booking? Choose Confirm or Cancel.", state, [
      { value: "confirm", label: "Confirm booking" },
      { value: "cancel", label: "Cancel" },
    ]);
  }

  if (!state.serviceId) {
    const services = await loadServices(client);
    if (/\b(service|services|price|prices|cost|offer|offers|menu)\b/i.test(text)) {
      return say(
        "Here are our active services and prices. Choose one to continue.",
        state,
        serviceOptions(services),
      );
    }
    const selected = matchChoice(text, serviceOptions(services));
    if (!selected)
      return say(
        "Welcome to Lush Beauty Salon. Which service would you like to book?",
        state,
        serviceOptions(services),
      );
    state = { ...state, serviceId: selected.value };
    return say(
      `Great choice: ${selected.label}. Which branch would you prefer?`,
      state,
      await branchChoices(client),
    );
  }

  if (!state.branchId) {
    const selected = matchChoice(text, await branchChoices(client));
    if (!selected)
      return say(
        "Please choose the salon branch for your appointment.",
        state,
        await branchChoices(client),
      );
    state = { ...state, branchId: selected.value };
    return say("What date would you like? You can type “tomorrow” or use YYYY-MM-DD.", state);
  }

  if (!state.bookingDate) {
    const date = parseDate(text);
    if (!date || date < todayInPakistan())
      return say("Please enter a future date, such as 2026-12-20 or “tomorrow”.", state);
    state = { ...state, bookingDate: date };
    return availabilityPrompt(client, state);
  }

  if (!state.slot) {
    const slots = await getAvailableSlots(client, state.bookingDate, state.branchId);
    const selected = matchChoice(text, slots);
    if (!selected) return say("Choose one of the currently available times.", state, slots);
    state = { ...state, slot: selected.value };
    return say("What name should I put on the booking?", state);
  }

  if (!state.customerName) {
    const name = text.replace(/^(my name is|name is|i am|i'm)\s+/i, "").trim();
    if (name.length < 2 || name.length > 120 || /\d{7,}/.test(name))
      return say("Please enter the customer’s name.", state);
    state = { ...state, customerName: name };
    return say("What phone number should we use for the booking?", state);
  }

  if (!state.phone) {
    const phoneText = text.match(/[+]?[0-9][0-9\s().-]{8,}[0-9]/)?.[0] ?? text;
    const phone = phoneText.replace(/[\s()-]/g, "");
    if (!/^[+]?[0-9]{10,15}$/.test(phone))
      return say("Please enter a valid phone number, including the country code if needed.", state);
    state = { ...state, phone };
    return say("How would you like to pay?", state, [
      { value: "onplace", label: "Pay at the salon", detail: "Holds the slot for 24 hours" },
      { value: "advance50", label: "50% advance" },
      { value: "full", label: "Pay in full" },
    ]);
  }

  if (!state.plan) {
    const plan = parsePlan(text);
    if (!plan)
      return say("Choose a payment plan to continue.", state, [
        { value: "onplace", label: "Pay at the salon", detail: "Holds the slot for 24 hours" },
        { value: "advance50", label: "50% advance" },
        { value: "full", label: "Pay in full" },
      ]);
    state = { ...state, plan, ...(plan === "onplace" ? { methodId: "cash" as const } : {}) };
    if (plan === "onplace") return confirmPrompt(client, state);
    return say("Which payment method will you use?", state, [
      { value: "easypaisa", label: "EasyPaisa" },
      { value: "jazzcash", label: "JazzCash" },
      { value: "bank", label: "Bank transfer / Raast" },
      { value: "cash", label: "Cash" },
    ]);
  }

  if (!state.methodId) {
    const methodId = parseMethod(text);
    if (!methodId)
      return say("Choose EasyPaisa, JazzCash, bank transfer, or cash.", state, [
        { value: "easypaisa", label: "EasyPaisa" },
        { value: "jazzcash", label: "JazzCash" },
        { value: "bank", label: "Bank transfer / Raast" },
        { value: "cash", label: "Cash" },
      ]);
    state = { ...state, methodId };
    if (methodId !== "cash")
      return say(
        "Enter the transaction ID / TID for your transfer. You can also choose Cash.",
        state,
      );
    return confirmPrompt(client, state);
  }

  if (!state.transactionId && state.methodId !== "cash") {
    if (text.trim().length < 4 || text.length > 120)
      return say("Please enter a valid transaction ID / TID (at least 4 characters).", state);
    state = { ...state, transactionId: text.trim() };
    return confirmPrompt(client, state);
  }

  return confirmPrompt(client, state);
}

async function confirmPrompt(
  client: ReturnType<typeof createSupabaseClient>,
  state: AgentState,
): Promise<AgentReply> {
  const [service, branch] = await Promise.all([
    client
      .from("services")
      .select("name, price, amount")
      .eq("id", state.serviceId!)
      .eq("is_active", true)
      .maybeSingle(),
    client
      .from("branches")
      .select("name")
      .eq("id", state.branchId!)
      .eq("is_active", true)
      .maybeSingle(),
  ]);
  if (service.error || !service.data)
    throw new HttpError(404, "That service is no longer available. Please restart the booking.");
  if (branch.error || !branch.data)
    throw new HttpError(404, "That branch is no longer available. Please restart the booking.");
  const total = service.data.amount;
  const due =
    state.plan === "full" ? total : state.plan === "advance50" ? Math.round(total / 2) : 0;
  const ref =
    state.reference ?? `LB-${randomUUID().replaceAll("-", "").slice(0, 12).toUpperCase()}`;
  const confirmedState = { ...state, reference: ref, awaitingConfirmation: true };
  return say(
    `Please confirm: ${service.data.name} at ${branch.data.name}, ${state.bookingDate} at ${state.slot}. Total Rs. ${total.toLocaleString("en-PK")}; due now Rs. ${due.toLocaleString("en-PK")}. Payment: ${state.plan}.`,
    confirmedState,
    [
      { value: "confirm", label: "Confirm booking" },
      { value: "cancel", label: "Cancel" },
    ],
  );
}

async function createBooking(
  client: ReturnType<typeof createSupabaseClient>,
  state: AgentState,
): Promise<AgentReply> {
  const { data, error } = await client.rpc("create_salon_booking", {
    p_reference: state.reference,
    p_customer_name: state.customerName,
    p_phone: state.phone,
    p_service_id: state.serviceId,
    p_branch_id: state.branchId,
    p_booking_date: state.bookingDate,
    p_slot: state.slot,
    p_plan: state.plan,
    p_method_id: state.methodId,
    p_transaction_id: state.transactionId || null,
  });
  if (error?.code === "23505") {
    const available = await availabilityPrompt(client, {
      ...state,
      slot: undefined,
      awaitingConfirmation: false,
      reference: undefined,
    });
    return {
      ...available,
      reply:
        "That slot was just booked by someone else. Please choose another available time. " +
        available.reply,
    };
  }
  if (error?.code === "P0002") throw new HttpError(404, error.message);
  if (error)
    throw new HttpError(400, "I couldn’t place the booking. Please restart and try again.");
  const booking = Array.isArray(data) ? data[0] : data;
  const saved = booking as { reference: string; amount_due: number; total_amount: number } | null;
  if (!saved) throw new HttpError(502, "Booking response was empty");
  return {
    reply: `Your booking is confirmed. Reference: ${saved.reference}. Total Rs. ${Number(saved.total_amount).toLocaleString("en-PK")}; due now Rs. ${Number(saved.amount_due).toLocaleString("en-PK")}.`,
    state: {},
    booking: saved,
  };
}

async function availabilityPrompt(
  client: ReturnType<typeof createSupabaseClient>,
  state: AgentState,
): Promise<AgentReply> {
  const slots = await getAvailableSlots(client, state.bookingDate!, state.branchId!);
  if (!slots.length)
    return say(
      "There are no free slots on that date. Please choose another date (for example, tomorrow).",
      { ...state, bookingDate: undefined, slot: undefined },
    );
  return say("Here are the available appointment times. Which one works for you?", state, slots);
}

async function getAvailableSlots(
  client: ReturnType<typeof createSupabaseClient>,
  date: string,
  branchId: string,
): Promise<Choice[]> {
  const { data, error } = await client.rpc("get_salon_booking_availability", {
    p_booking_date: date,
    p_branch_id: branchId,
  });
  if (error?.code === "P0002")
    throw new HttpError(
      404,
      "That branch is unavailable. Please restart and choose another branch.",
    );
  if (error)
    throw new HttpError(
      502,
      "I can’t check appointment times right now. Please try again shortly.",
    );
  return ((data ?? []) as { slot: string; is_booked: boolean }[])
    .filter((item) => !item.is_booked)
    .map((item) => ({ value: item.slot, label: item.slot }));
}

async function serviceChoices(client: ReturnType<typeof createSupabaseClient>) {
  return serviceOptions(await loadServices(client));
}

async function loadServices(client: ReturnType<typeof createSupabaseClient>) {
  const { data, error } = await client
    .from("services")
    .select("id, name, price, amount, category")
    .eq("is_active", true)
    .order("sort_order", { ascending: true });
  if (error) throw new HttpError(502, "I can’t load services right now. Please try again shortly.");
  return data ?? [];
}

function serviceOptions(
  services: { id: string; name: string; price: string; amount: number; category: string }[],
): Choice[] {
  return services.map((item) => ({
    value: item.id,
    label: item.name,
    detail: `${item.category} · ${item.price}`,
  }));
}

async function branchChoices(client: ReturnType<typeof createSupabaseClient>): Promise<Choice[]> {
  const { data, error } = await client
    .from("branches")
    .select("id, name, address")
    .eq("is_active", true)
    .order("sort_order", { ascending: true });
  if (error) throw new HttpError(502, "I can’t load branches right now. Please try again shortly.");
  return (data ?? []).map((branch: { id: string; name: string; address: string }) => ({
    value: branch.id,
    label: branch.name,
    detail: branch.address,
  }));
}

function matchChoice(message: string, choices: Choice[]): Choice | undefined {
  const text = normalize(message);
  const number = Number(text);
  if (/^[1-9][0-9]*$/.test(text) && choices[number - 1]) return choices[number - 1];
  const exact = choices.find(
    (choice) => normalize(choice.value) === text || normalize(choice.label) === text,
  );
  if (exact) return exact;
  const ignoredWords = new Set([
    "i",
    "want",
    "book",
    "booking",
    "please",
    "service",
    "for",
    "me",
    "the",
    "a",
    "an",
    "at",
    "branch",
    "time",
    "slot",
  ]);
  const queryTerms = text.split(" ").filter((term) => term.length > 2 && !ignoredWords.has(term));
  const matches = choices.filter((choice) => {
    const label = normalize(choice.label);
    const labelTerms = new Set(label.split(" "));
    return (
      text.length > 2 &&
      (label.includes(text) ||
        text.includes(label) ||
        queryTerms.some((term) => labelTerms.has(term)))
    );
  });
  return matches.length === 1 ? matches[0] : undefined;
}

function normalize(value: string) {
  return value
    .toLocaleLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function parseDate(text: string): string | undefined {
  const lower = text.toLowerCase();
  const today = todayInPakistan();
  if (/\btoday\b/.test(lower)) return today;
  if (/\btomorrow\b/.test(lower)) {
    const date = new Date(`${today}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() + 1);
    return date.toISOString().slice(0, 10);
  }
  const iso = text.match(/\b20\d{2}-\d{2}-\d{2}\b/)?.[0];
  if (iso && z.string().date().safeParse(iso).success) return iso;
  const numeric = text.match(/\b(\d{1,2})[/-](\d{1,2})[/-](20\d{2})\b/);
  if (numeric) {
    const [, day, month, year] = numeric;
    const date = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    if (z.string().date().safeParse(date).success) return date;
  }
  if (/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b/i.test(text)) {
    const timestamp = Date.parse(text);
    if (Number.isFinite(timestamp)) {
      const date = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Karachi",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(new Date(timestamp));
      if (z.string().date().safeParse(date).success) return date;
    }
  }
  return undefined;
}

function parsePlan(text: string): AgentState["plan"] {
  const value = text.toLowerCase();
  if (/\b(on ?place|at salon|at the salon|pay there|cash later|pay later)\b/.test(value))
    return "onplace";
  if (/\b(advance|half|50\s*%|50 percent)\b/.test(value)) return "advance50";
  if (/\b(full|all|entire|100\s*%)\b/.test(value)) return "full";
  return undefined;
}

function parseMethod(text: string): NonNullable<AgentState["methodId"]> | undefined {
  const value = text.toLowerCase();
  if (value.includes("easypaisa") || value.includes("easy paisa")) return "easypaisa";
  if (value.includes("jazzcash") || value.includes("jazz cash")) return "jazzcash";
  if (value.includes("bank") || value.includes("raast")) return "bank";
  if (value.includes("cash")) return "cash";
  return undefined;
}

function say(reply: string, state: AgentState, choices?: Choice[]): AgentReply {
  return { reply, state, ...(choices ? { choices } : {}) };
}
