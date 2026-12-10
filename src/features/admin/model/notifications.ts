
import { supabase } from "@/infrastructure/supabase/client";

export const NOTIFICATIONS_CONFIG = {
  enabled: true,
  pollSeconds:
    Number(import.meta.env["VITE_NOTIFICATIONS_POLL_SECONDS"] ?? 30) || 30,
};

export type NotificationKind =
  | "booking"
  | "payment"
  | "reminder"
  | "customer"
  | "system";

export type AppNotification = {
  id: string;
  kind: NotificationKind;
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
  bookingId: string | null;
  customerId: string | null;
};

type NotificationRow = {
  id: string;
  title: string;
  message: string;
  type: string;
  is_read: boolean;
  created_at: string;
  booking_id: string | null;
  customer_id: string | null;
};

const mapNotification = (row: NotificationRow): AppNotification => ({
  id: row.id,
  kind: [
    "booking",
    "payment",
    "reminder",
    "customer",
    "system",
  ].includes(row.type)
    ? (row.type as NotificationKind)
    : "system",
  title: row.title,
  body: row.message,
  createdAt: row.created_at,
  read: row.is_read,
  bookingId: row.booking_id,
  customerId: row.customer_id,
});

export async function fetchNotifications(): Promise<AppNotification[]> {
  const { data, error } = await supabase
    .from("notifications")
    .select(
      "id, title, message, type, is_read, created_at, booking_id, customer_id"
    )
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    console.error("Notifications fetch error:", error);
    return [];
  }

  return (data ?? []).map((row) =>
    mapNotification(row as NotificationRow)
  );
}

export async function markNotificationRead(
  id: string
): Promise<boolean> {
  const { error } = await supabase
    .from("notifications")
    .update({ is_read: true })
    .eq("id", id);

  if (error) {
    console.error("Mark notification read error:", error);
    return false;
  }

  return true;
}

export async function markAllNotificationsRead(): Promise<boolean> {
  const { error } = await supabase
    .from("notifications")
    .update({ is_read: true })
    .eq("is_read", false);

  if (error) {
    console.error("Mark all notifications read error:", error);
    return false;
  }

  return true;
}

export function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.round(diff / 60000);

  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;

  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;

  return `${Math.round(hrs / 24)}d ago`;
}
