
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Bell,
  CalendarCheck,
  CheckCheck,
  CreditCard,
  Info,
  Clock,
} from "lucide-react";

import {
  NOTIFICATIONS_CONFIG,
  fetchNotifications,
  markNotificationRead,
  markAllNotificationsRead,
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
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  const wrapRef = useRef<HTMLDivElement>(null);

  // Database se notifications load karna
  const load = async () => {
    const data = await fetchNotifications();
    setItems(data);
    setLoading(false);
  };

  useEffect(() => {
    let alive = true;

    const refresh = async () => {
      const data = await fetchNotifications();

      if (alive) {
        setItems(data);
        setLoading(false);
      }
    };

    void refresh();

    const interval = window.setInterval(
      () => void refresh(),
      NOTIFICATIONS_CONFIG.pollSeconds * 1000
    );

    return () => {
      alive = false;
      window.clearInterval(interval);
    };
  }, []);

  // Dropdown ke bahar click karne par close
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (
        wrapRef.current &&
        !wrapRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", onClick);

    return () => {
      document.removeEventListener("mousedown", onClick);
    };
  }, []);

  const unread = useMemo(
    () => items.filter((notification) => !notification.read).length,
    [items]
  );

  // Sab notifications read karna
  const markAllRead = async () => {
    if (unread === 0 || updating) return;

    setUpdating(true);

    const success = await markAllNotificationsRead();

    if (success) {
      setItems((previous) =>
        previous.map((notification) => ({
          ...notification,
          read: true,
        }))
      );
    }

    setUpdating(false);
  };

  // Single notification read karna
  const markRead = async (id: string) => {
    const notification = items.find((item) => item.id === id);

    if (!notification || notification.read) return;

    const success = await markNotificationRead(id);

    if (success) {
      setItems((previous) =>
        previous.map((item) =>
          item.id === id ? { ...item, read: true } : item
        )
      );
    }
  };

  return (
    <div className="relative" ref={wrapRef}>
      <button
        type="button"
        aria-label={`Notifications${unread ? ` (${unread} unread)` : ""}`}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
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
              disabled={unread === 0 || updating}
              className="inline-flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
            >
              <CheckCheck className="size-3.5" aria-hidden />
              {updating ? "Updating..." : "Mark all read"}
            </button>
          </div>

          <ul className="max-h-80 divide-y divide-border overflow-y-auto">
            {loading ? (
              <li className="px-4 py-8 text-center text-sm text-muted-foreground">
                Loading notifications...
              </li>
            ) : items.length === 0 ? (
              <li className="px-4 py-8 text-center text-sm text-muted-foreground">
                No notifications yet.
              </li>
            ) : (
              items.map((notification) => {
                const Icon = ICONS[notification.kind] ?? Info;

                return (
                  <li key={notification.id}>
                    <button
                      type="button"
                      onClick={() => void markRead(notification.id)}
                      className={`flex w-full gap-3 px-4 py-3 text-left transition-colors hover:bg-accent/40 ${
                        notification.read ? "opacity-70" : ""
                      }`}
                    >
                      <span className="mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10">
                        <Icon
                          className="size-4 text-primary"
                          aria-hidden
                        />
                      </span>

                      <span className="min-w-0">
                        <span className="flex items-center gap-2">
                          <span className="truncate text-sm font-medium">
                            {notification.title}
                          </span>

                          {!notification.read && (
                            <span className="size-1.5 shrink-0 rounded-full bg-primary" aria-hidden />
                          )}
                        </span>

                        <span className="mt-0.5 block text-xs text-muted-foreground">
                          {notification.body}
                        </span>

                        <span className="mt-1 block text-[11px] text-muted-foreground">
                          {timeAgo(notification.createdAt)}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
