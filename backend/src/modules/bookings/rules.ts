import { z } from "zod";

export const paymentPlanSchema = z.enum(["advance50", "full", "onplace"]);

export const slotSchema = z.string().regex(/^(0?[1-9]|1[0-2]):[0-5][0-9]\s?(AM|PM)$/i);
export const bookingDateSchema = z.string().date();

export function todayInPakistan() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Karachi", year: "numeric", month: "2-digit", day: "2-digit",
  }).format(new Date());
}
