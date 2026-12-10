import type { BookingRow } from "@/features/booking/api/bookings.functions";

function cell(value: unknown) {
  const s = value === null || value === undefined ? "" : String(value);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

const HEADERS = [
  "Reference",
  "Customer",
  "Phone",
  "Service",
  "Date",
  "Slot",
  "Plan",
  "Payment method",
  "Transaction ID",
  "Amount paid (PKR)",
  "Total (PKR)",
  "Status",
  "WhatsApp sent",
  "Created at",
];

export function bookingsToCsv(bookings: BookingRow[]) {
  const rows = bookings.map((b) => [
    b.reference,
    b.customer_name,
    b.phone,
    b.service_name,
    b.booking_date,
    b.slot || "Flexible",
    b.plan,
    b.method_name,
    b.transaction_id ?? "",
    b.amount_due,
    b.total_amount,
    b.status,
    b.whatsapp_sent ? "yes" : "no",
    b.created_at,
  ]);
  return [HEADERS, ...rows].map((r) => r.map(cell).join(",")).join("\n");
}

export function downloadCsv(filename: string, csv: string) {
  const blob = new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
