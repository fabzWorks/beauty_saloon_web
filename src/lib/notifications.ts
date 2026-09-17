/**
 * Notifications
 * -------------
 * Everything here is driven by env vars so real providers can be wired later
 * without touching the UI. Until the env vars are filled in, the app runs in
 * "demo" mode and shows the dummy notifications below.
 *
 * Add these to your .env (all optional):
 *   VITE_NOTIFICATIONS_ENABLED=true          # master switch for live mode
 *   VITE_NOTIFICATIONS_DEMO=true             # show dummy notifications
 *   VITE_NOTIFICATIONS_WEBHOOK_URL=          # POST endpoint for outgoing alerts
 *   VITE_NOTIFICATIONS_EMAIL_TO=             # where email alerts should go
 *   VITE_NOTIFICATIONS_WHATSAPP_TO=          # number that receives WhatsApp alerts
 *   VITE_NOTIFICATIONS_POLL_SECONDS=60       # how often to refresh
 */

const env = import.meta.env as Record<string, string | undefined>;

const bool = (v: string | undefined, fallback: boolean) =>
  v === undefined || v === "" ? fallback : v === "true" || v === "1";

export const NOTIFICATIONS_CONFIG = {
  enabled: bool(env["VITE_NOTIFICATIONS_ENABLED"], false),
  demo: bool(env["VITE_NOTIFICATIONS_DEMO"], true),
  webhookUrl: env["VITE_NOTIFICATIONS_WEBHOOK_URL"] ?? "",
  emailTo: env["VITE_NOTIFICATIONS_EMAIL_TO"] ?? "",
  whatsappTo: env["VITE_NOTIFICATIONS_WHATSAPP_TO"] ?? "",
  pollSeconds: Number(env["VITE_NOTIFICATIONS_POLL_SECONDS"] ?? 60) || 60,
};

export type NotificationKind = "booking" | "payment" | "reminder" | "system";

export type AppNotification = {
  id: string;
  kind: NotificationKind;
  title: string;
  body: string;
  /** ISO timestamp */
  createdAt: string;
  read: boolean;
};

const minutesAgo = (m: number) => new Date(Date.now() - m * 60_000).toISOString();

/** Dummy data — replace by a real feed once VITE_NOTIFICATIONS_ENABLED=true. */
export const DEMO_NOTIFICATIONS: AppNotification[] = [
  {
    id: "n1",
    kind: "booking",
    title: "New booking request",
    body: "Ayesha Khan requested Bridal Makeup for Sat, 10:00 AM (ref LBS-4821).",
    createdAt: minutesAgo(4),
    read: false,
  },
  {
    id: "n2",
    kind: "payment",
    title: "Advance payment received",
    body: "Rs. 12,500 advance via EasyPaisa — transaction TX-99231 (ref LBS-4819).",
    createdAt: minutesAgo(38),
    read: false,
  },
  {
    id: "n3",
    kind: "reminder",
    title: "Slot filling fast",
    body: "Only 1 slot left for Friday evening. Consider opening an extra chair.",
    createdAt: minutesAgo(150),
    read: false,
  },
  {
    id: "n4",
    kind: "booking",
    title: "WhatsApp confirmation sent",
    body: "Confirmation message delivered to Maryam Iqbal (ref LBS-4810).",
    createdAt: minutesAgo(400),
    read: true,
  },
  {
    id: "n5",
    kind: "system",
    title: "Demo notifications",
    body: "These are sample alerts. Set VITE_NOTIFICATIONS_ENABLED=true and add your provider details in .env to go live.",
    createdAt: minutesAgo(1440),
    read: true,
  },
];

const READ_KEY = "lush.notifications.read";

export function loadReadIds(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(READ_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

export function saveReadIds(ids: string[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(READ_KEY, JSON.stringify(ids));
  } catch {
    /* ignore */
  }
}

/**
 * Fetch notifications. In demo mode returns the dummy list; when enabled it
 * calls your webhook (GET) and expects an array of AppNotification.
 */
export async function fetchNotifications(): Promise<AppNotification[]> {
  const readIds = loadReadIds();
  const withRead = (list: AppNotification[]) =>
    list.map((n) => (readIds.includes(n.id) ? { ...n, read: true } : n));

  if (!NOTIFICATIONS_CONFIG.enabled || !NOTIFICATIONS_CONFIG.webhookUrl) {
    return NOTIFICATIONS_CONFIG.demo ? withRead(DEMO_NOTIFICATIONS) : [];
  }

  try {
    const res = await fetch(NOTIFICATIONS_CONFIG.webhookUrl, { headers: { accept: "application/json" } });
    if (!res.ok) throw new Error(`Notifications feed returned ${res.status}`);
    const data = (await res.json()) as AppNotification[];
    return withRead(Array.isArray(data) ? data : []);
  } catch {
    return NOTIFICATIONS_CONFIG.demo ? withRead(DEMO_NOTIFICATIONS) : [];
  }
}

/** Outgoing alert (e.g. new booking). No-op until the webhook env var is set. */
export async function sendNotification(payload: {
  kind: NotificationKind;
  title: string;
  body: string;
}): Promise<boolean> {
  if (!NOTIFICATIONS_CONFIG.enabled || !NOTIFICATIONS_CONFIG.webhookUrl) {
    if (import.meta.env.DEV) console.info("[notifications] demo mode, not sent:", payload);
    return false;
  }
  try {
    const res = await fetch(NOTIFICATIONS_CONFIG.webhookUrl, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        ...payload,
        emailTo: NOTIFICATIONS_CONFIG.emailTo || undefined,
        whatsappTo: NOTIFICATIONS_CONFIG.whatsappTo || undefined,
        sentAt: new Date().toISOString(),
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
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
