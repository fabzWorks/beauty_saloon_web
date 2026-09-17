import { useEffect, useMemo, useRef, useState } from "react";
import { Bell, CalendarCheck, CheckCheck, CreditCard, Info, Clock } from "lucide-react";
import {
  NOTIFICATIONS_CONFIG,
  fetchNotifications,
  loadReadIds,
  saveReadIds,
  timeAgo,
  type AppNotification,
  type NotificationKind,
} from "@/lib/notifications";

const ICONS: Record<NotificationKind, typeof Bell> = {
  booking: CalendarCheck,
  payment: CreditCard,
  reminder: Clock,
  system: Info,
};

export function NotificationsBell() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<AppNotification[]>([]);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      const data = await fetchNotifications();
      if (alive) setItems(data);
    };
    void load();
    const id = window.setInterval(() => void load(), NOTIFICATIONS_CONFIG.pollSeconds * 1000);
    return () => {
      alive = false;
      window.clearInterval(id);
    };
  }, []);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const unread = useMemo(() => items.filter((n) => !n.read).length, [items]);

  const markAllRead = () => {
    const ids = Array.from(new Set([...loadReadIds(), ...items.map((n) => n.id)]));
    saveReadIds(ids);
    setItems((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const markRead = (id: string) => {
    saveReadIds(Array.from(new Set([...loadReadIds(), id])));
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  return (
    <div className="relative" ref={wrapRef}>
      <button
        type="button"
        aria-label={`Notifications${unread ? ` (${unread} unread)` : ""}`}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="relative inline-flex min-h-11 items-center gap-2 rounded-full border border-border px-4 text-sm font-medium transition-colors hover:bg-accent"
      >
        <Bell className="size-4" aria-hidden />
        Notifications
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 inline-flex size-5 items-center justify-center rounded-full bg-primary text-[10px] font-semibold text-primary-foreground">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-border bg-card shadow-lg">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <p className="text-sm font-medium">Notifications</p>
            <button
              type="button"
              onClick={markAllRead}
              className="inline-flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-primary"
            >
              <CheckCheck className="size-3.5" aria-hidden />
              Mark all read
            </button>
          </div>

          <ul className="max-h-80 divide-y divide-border overflow-y-auto">
            {items.length === 0 && (
              <li className="px-4 py-8 text-center text-sm text-muted-foreground">No notifications yet.</li>
            )}
            {items.map((n) => {
              const Icon = ICONS[n.kind] ?? Info;
              return (
                <li key={n.id}>
                  <button
                    type="button"
                    onClick={() => markRead(n.id)}
                    className={`flex w-full gap-3 px-4 py-3 text-left transition-colors hover:bg-accent/40 ${
                      n.read ? "opacity-70" : ""
                    }`}
                  >
                    <span className="mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10">
                      <Icon className="size-4 text-primary" aria-hidden />
                    </span>
                    <span className="min-w-0">
                      <span className="flex items-center gap-2">
                        <span className="truncate text-sm font-medium">{n.title}</span>
                        {!n.read && <span className="size-1.5 shrink-0 rounded-full bg-primary" aria-hidden />}
                      </span>
                      <span className="mt-0.5 block text-xs text-muted-foreground">{n.body}</span>
                      <span className="mt-1 block text-[11px] text-muted-foreground">{timeAgo(n.createdAt)}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>

          {!NOTIFICATIONS_CONFIG.enabled && (
            <p className="border-t border-border bg-muted/30 px-4 py-2 text-[11px] text-muted-foreground">
              Demo mode — set VITE_NOTIFICATIONS_ENABLED and your webhook in .env to go live.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
