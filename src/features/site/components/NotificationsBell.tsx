
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Bell,
  CalendarCheck,
  CheckCheck,
  CreditCard,
  Info,
  Clock,
  Users,
  ChevronRight,
} from "lucide-react";

import {
  NOTIFICATIONS_CONFIG,
  fetchNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  timeAgo,
  type AppNotification,
  type NotificationKind,
} from "@/features/admin/model/notifications";

const ICONS: Record<NotificationKind, typeof Bell> = {
  booking: CalendarCheck,
  payment: CreditCard,
  reminder: Clock,
  customer: Users,
  system: Info,
};

type NotificationsBellProps = {
  onOpenNotification?: (notification: AppNotification) => void;
};

export function NotificationsBell({
  onOpenNotification,
}: NotificationsBellProps) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  const wrapRef = useRef<HTMLDivElement>(null);

  // Database se notifications load karna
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

  // Notification click par related details open karna
  const handleNotificationClick = async (
    notification: AppNotification
  ) => {
    if (!notification.read) {
      await markRead(notification.id);
    }

    setOpen(false);

    onOpenNotification?.(notification);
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
            <div>
              <p className="text-sm font-medium">Notifications</p>
              <p className="text-[11px] text-muted-foreground">
                {unread} unread notifications
              </p>
            </div>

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

          <ul className="max-h-96 divide-y divide-border overflow-y-auto">
            {loading ? (
              <li className="px-4 py-8 text-center text-sm text-muted-foreground">
                Loading notifications...
              </li>
            ) : items.length === 0 ? (
              <li className="px-4 py-8 text-center text-sm text-muted-foreground">
                <Bell className="mx-auto mb-2 size-7 opacity-40" />
                No notifications yet.
              </li>
            ) : (
              items.map((notification) => {
                const Icon = ICONS[notification.kind] ?? Info;

                return (
                  <li key={notification.id}>
                    <button
                      type="button"
                      onClick={() =>
                        void handleNotificationClick(notification)
                      }
                      className={`group flex w-full gap-3 px-4 py-3 text-left transition-colors hover:bg-accent/50 ${
                        notification.read ? "opacity-70" : "bg-primary/[0.03]"
                      }`}
                    >
                      <span className="mt-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10">
                        <Icon
                          className="size-4 text-primary"
                          aria-hidden
                        />
                      </span>

                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2">
                          <span className="truncate text-sm font-medium">
                            {notification.title}
                          </span>

                          {!notification.read && (
                            <span
                              className="size-1.5 shrink-0 rounded-full bg-primary"
                              aria-label="Unread"
                            />
                          )}
                        </span>

                        <span className="mt-1 block text-xs leading-5 text-muted-foreground">
                          {notification.body}
                        </span>

                        <span className="mt-2 flex items-center justify-between">
                          <span className="text-[11px] text-muted-foreground">
                            {timeAgo(notification.createdAt)}
                          </span>

                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-primary opacity-0 transition group-hover:opacity-100">
                            View details
                            <ChevronRight className="size-3" />
                          </span>
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })
            )}
          </ul>

          <div className="border-t border-border px-4 py-3 text-center">
            <p className="text-[11px] text-muted-foreground">
              Showing latest {items.length} notifications
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
