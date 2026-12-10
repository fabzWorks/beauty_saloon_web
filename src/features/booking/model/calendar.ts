export const TIME_SLOTS = [
  "10:00 AM",
  "11:30 AM",
  "01:00 PM",
  "02:30 PM",
  "04:00 PM",
  "05:30 PM",
] as const;

export type SlotState = "available" | "limited" | "booked";

export function toKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Deterministic pseudo-random so availability is stable per date/slot. */
function hash(str: string) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function slotState(dateKey: string, slot: string): SlotState {
  const n = hash(`${dateKey}|${slot}`) % 10;
  if (n < 3) return "booked";
  if (n < 5) return "limited";
  return "available";
}

export function dayStates(dateKey: string) {
  const states = TIME_SLOTS.map((s) => slotState(dateKey, s));
  const open = states.filter((s) => s !== "booked").length;
  return { states, open, full: open === 0 };
}

export function isPastDay(d: Date) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return d.getTime() < today.getTime();
}

export function formatLongDate(d: Date) {
  return d.toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}
