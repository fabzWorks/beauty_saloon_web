import type { BookingRow, BookingStatus } from "@/features/booking/api/bookings.functions";

export const TEMPLATE_TOKENS = [
  "{name}",
  "{reference}",
  "{service}",
  "{date}",
  "{slot}",
  "{plan}",
  "{method}",
  "{amount_due}",
  "{total_amount}",
] as const;

export const DEFAULT_TEMPLATES: Record<BookingStatus, string> = {
  pending:
    "Hi {name}! We received your Lush Beauty Salon booking {reference} for {service} on {date} at {slot}. Please confirm the details and we'll lock your slot.",
  confirmed:
    "Hi {name}! Your Lush Beauty Salon booking {reference} for {service} on {date} at {slot} is confirmed. See you soon!",
  completed:
    "Hi {name}! Thank you for visiting Lush Beauty Salon for {service}. We hope you loved your appointment.",
  cancelled:
    "Hi {name}, your Lush Beauty Salon booking {reference} for {service} on {date} has been cancelled. Reply here if you'd like to rebook.",
};

const STORAGE_KEY = "lush-wa-templates";

export function loadTemplates(): Record<BookingStatus, string> {
  if (typeof window === "undefined") return { ...DEFAULT_TEMPLATES };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_TEMPLATES };
    const parsed = JSON.parse(raw) as Partial<Record<BookingStatus, string>>;
    return { ...DEFAULT_TEMPLATES, ...parsed };
  } catch {
    return { ...DEFAULT_TEMPLATES };
  }
}

export function saveTemplates(templates: Record<BookingStatus, string>) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(templates));
}

export function renderTemplate(template: string, booking: BookingRow) {
  const map: Record<string, string> = {
    "{name}": booking.customer_name,
    "{reference}": booking.reference,
    "{service}": booking.service_name,
    "{date}": booking.booking_date,
    "{slot}": booking.slot || "Flexible",
    "{plan}": booking.plan,
    "{method}": booking.method_name,
    "{amount_due}": `PKR ${booking.amount_due.toLocaleString("en-PK")}`,
    "{total_amount}": `PKR ${booking.total_amount.toLocaleString("en-PK")}`,
  };
  return template.replace(
    /\{(name|reference|service|date|slot|plan|method|amount_due|total_amount)\}/g,
    (m) => map[m] ?? m,
  );
}
