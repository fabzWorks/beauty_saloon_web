
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Bell,
  BellRing,
  CalendarDays,
  UserRound,
  Check,
  CheckCheck,
  Loader2,
  RefreshCw,
  Inbox,
} from "lucide-react";

import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  timeAgo,
  type AppNotification,
} from "@/features/admin/model/notifications";

type NotificationsSectionProps = {
  onOpenNotification: (notification: AppNotification) => void;
};

type NotificationFilter = "all" | "unread" | "read";

export function NotificationsSection({
  onOpenNotification,
}: NotificationsSectionProps) {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<NotificationFilter>("all");

  const notificationsQuery = useQuery({
    queryKey: ["admin-notifications"],
    queryFn: fetchNotifications,
    refetchInterval: 30000,
  });

  const notifications = notificationsQuery.data ?? [];

  const unreadCount = notifications.filter(
    (notification) => !notification.read
  ).length;

  const filteredNotifications = notifications.filter((notification) => {
    if (filter === "unread") return !notification.read;
    if (filter === "read") return notification.read;
    return true;
  });

  const markOneMutation = useMutation({
    mutationFn: markNotificationRead,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["admin-notifications"],
      });
    },
  });

  const markAllMutation = useMutation({
    mutationFn: markAllNotificationsRead,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["admin-notifications"],
      });
    },
  });

  async function handleOpen(notification: AppNotification) {
    if (!notification.read) {
      await markOneMutation.mutateAsync(notification.id);
    }

    onOpenNotification(notification);
  }

  function getNotificationIcon(notification: AppNotification) {
    if (notification.kind === "customer") {
      return UserRound;
    }

    if (notification.kind === "booking") {
      return CalendarDays;
    }

    return Bell;
  }

  return (
    <div className="mx-auto max-w-[1400px]">
      {/* HEADER */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-[#9A8B70]">
            Management
          </p>

          <h1 className="mt-1 text-3xl font-semibold text-[#29483D]">
            Notifications
          </h1>

          <p className="mt-2 text-sm text-[#89938C]">
            Stay updated with bookings and customer activity.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void notificationsQuery.refetch()}
            disabled={notificationsQuery.isFetching}
            className="inline-flex min-h-10 items-center gap-2 rounded-full border border-[#DDE4DD] bg-white px-4 text-sm font-medium text-[#526158] hover:bg-[#F5F7F4] disabled:opacity-60"
          >
            <RefreshCw
              className={`size-4 ${
                notificationsQuery.isFetching ? "animate-spin" : ""
              }`}
            />
            Refresh
          </button>

          <button
            type="button"
            onClick={() => markAllMutation.mutate()}
            disabled={unreadCount === 0 || markAllMutation.isPending}
            className="inline-flex min-h-10 items-center gap-2 rounded-full bg-[#29483D] px-4 text-sm font-medium text-white hover:bg-[#203C32] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {markAllMutation.isPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <CheckCheck className="size-4" />
            )}
            Mark all as read
          </button>
        </div>
      </div>

      {/* STATS */}
      <div className="mt-7 grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#E9EDE8] bg-white p-5 shadow-sm">
          <div className="flex size-11 items-center justify-center rounded-xl bg-[#EAF0EB] text-[#29483D]">
            <Bell className="size-5" />
          </div>

          <p className="mt-4 text-sm text-[#89938C]">
            Total Notifications
          </p>

          <p className="mt-1 text-3xl font-semibold text-[#29483D]">
            {notifications.length}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E9EDE8] bg-white p-5 shadow-sm">
          <div className="flex size-11 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
            <BellRing className="size-5" />
          </div>

          <p className="mt-4 text-sm text-[#89938C]">
            Unread Notifications
          </p>

          <p className="mt-1 text-3xl font-semibold text-[#29483D]">
            {unreadCount}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E9EDE8] bg-white p-5 shadow-sm">
          <div className="flex size-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <Check className="size-5" />
          </div>

          <p className="mt-4 text-sm text-[#89938C]">
            Read Notifications
          </p>

          <p className="mt-1 text-3xl font-semibold text-[#29483D]">
            {notifications.length - unreadCount}
          </p>
        </div>
      </div>

      {/* FILTERS */}
      <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-[#29483D]">
            Notification History
          </h2>

          <p className="mt-1 text-xs text-[#89938C]">
            Select a notification to open its related record.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              ["all", "All"],
              ["unread", "Unread"],
              ["read", "Read"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setFilter(value)}
              className={`min-h-9 rounded-full px-4 text-sm font-medium transition ${
                filter === value
                  ? "bg-[#29483D] text-white"
                  : "border border-[#DDE4DD] bg-white text-[#68766D] hover:bg-[#F5F7F4]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* ERROR */}
      {notificationsQuery.isError && (
        <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          Could not load notifications:{" "}
          {notificationsQuery.error.message}
        </div>
      )}

      {/* LIST */}
      <div className="mt-5 overflow-hidden rounded-2xl border border-[#E9EDE8] bg-white shadow-sm">
        {notificationsQuery.isLoading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="size-7 animate-spin text-[#29483D]" />
          </div>
        ) : filteredNotifications.length === 0 ? (
          <div className="px-5 py-16 text-center">
            <Inbox className="mx-auto size-10 text-[#A5B0A8]" />

            <p className="mt-3 font-medium text-[#29483D]">
              No notifications found
            </p>

            <p className="mt-1 text-sm text-[#89938C]">
              {filter === "unread"
                ? "You are all caught up."
                : filter === "read"
                  ? "No read notifications yet."
                  : "New notifications will appear here."}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#EEF0EC]">
            {filteredNotifications.map((notification) => {
              const Icon = getNotificationIcon(notification);

              return (
                <button
                  key={notification.id}
                  type="button"
                  onClick={() => void handleOpen(notification)}
                  className={`flex w-full items-start gap-4 p-5 text-left transition hover:bg-[#F7F9F6] md:px-7 ${
                    notification.read ? "bg-white" : "bg-[#F4F8F3]"
                  }`}
                >
                  <div
                    className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${
                      notification.kind === "customer"
                        ? "bg-blue-50 text-blue-700"
                        : notification.kind === "booking"
                          ? "bg-[#EAF0EB] text-[#29483D]"
                          : "bg-amber-50 text-amber-700"
                    }`}
                  >
                    <Icon className="size-5" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-[#29483D]">
                        {notification.title}
                      </p>

                      {!notification.read && (
                        <span className="size-2 rounded-full bg-[#29483D]" />
                      )}
                    </div>

                    <p className="mt-1 text-sm leading-6 text-[#68766D]">
                      {notification.body}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-[#89938C]">
                      <span>{timeAgo(notification.createdAt)}</span>

                      <span className="capitalize">
                        {notification.kind}
                      </span>

                      {notification.bookingId && (
                        <span>Booking record</span>
                      )}

                      {notification.customerId && (
                        <span>Customer record</span>
                      )}
                    </div>
                  </div>

                  <div className="shrink-0 pt-1">
                    {notification.read ? (
                      <Check className="size-4 text-[#9AA69D]" />
                    ) : (
                      <span className="rounded-full bg-[#29483D] px-3 py-1 text-[11px] font-medium text-white">
                        New
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
