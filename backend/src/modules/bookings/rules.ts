import { z } from "zod";

export const paymentPlanSchema = z.enum(["advance50", "full", "onplace"]);
export const paymentMethodNames = {
  easypaisa: "EasyPaisa",
  jazzcash: "JazzCash",
  bank: "Bank Transfer / Raast",
  cash: "Cash on Arrival",
} as const;

export const slotSchema = z.string().regex(/^(0?[1-9]|1[0-2]):[0-5][0-9]\s?(AM|PM)$/i);
export const bookingDateSchema = z.string().date();

export const DEFAULT_BOOKING_SLOTS = [
  "10:00 AM", "11:30 AM", "01:00 PM", "02:30 PM", "04:00 PM", "05:30 PM",
];

export function todayInPakistan() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Karachi", year: "numeric", month: "2-digit", day: "2-digit",
  }).format(new Date());
}
