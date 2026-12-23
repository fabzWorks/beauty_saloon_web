import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { createBooking, createCustomerBooking } from "@/features/booking/api/bookings.functions";
import { supabase } from "@/infrastructure/supabase/client";
import { apiRequest } from "@/infrastructure/api/client";
import {
  FALLBACK_PUBLIC_SERVICES,
  fetchPublicServices,
  PUBLIC_SERVICES_QUERY_KEY,
} from "@/features/catalog/api/public-services";
import {
  FALLBACK_PUBLIC_BRANCHES,
  fetchPublicBranches,
  PUBLIC_BRANCHES_QUERY_KEY,
} from "@/features/salon/api/public-branches";

import {
  BadgeCheck,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  CreditCard,
  MessageCircle,
  Navigation,
  Phone,
  Sparkles,
} from "lucide-react";

import { SALON, waLink } from "@/features/salon/model/config";
import { useSelectedBranch } from "@/features/salon/model/SelectedBranchProvider";
import { useSalonBranding } from "@/features/salon/model/useSalonBranding";
import { PUBLIC_DATA_REFRESH_MS } from "@/infrastructure/api/client";
import { getActiveTenantSlug } from "@/infrastructure/api/client";
import { formatLongDate, isPastDay, toKey } from "@/features/booking/model/calendar";
import { payableAmount, pkr } from "@/features/booking/model/payments";
import type { PaymentPlan } from "@/features/booking/model/payments";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";

export const Route = createFileRoute("/booking")({
  validateSearch: (
    search: Record<string, unknown>,
  ): { service?: string; branch?: string; date?: string; slot?: string } => ({
    ...(typeof search["service"] === "string" ? { service: search["service"] } : {}),
    ...(typeof search["branch"] === "string" ? { branch: search["branch"] } : {}),
    ...(typeof search["date"] === "string" ? { date: search["date"] } : {}),
    ...(typeof search["slot"] === "string" ? { slot: search["slot"] } : {}),
  }),

  head: () => ({
    meta: [
      { title: "Book & Pay Online | Lush Beauty Salon Rawalpindi" },
      {
        name: "description",
        content:
          "Book your appointment at Lush Beauty Salon. Select your preferred branch, service, date and time.",
      },
      {
        property: "og:title",
        content: "Booking & Payment | Lush Beauty Salon Rawalpindi",
      },
      {
        property: "og:description",
        content: "Pick a date and time, then pay online or confirm on WhatsApp.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "/booking" }],
  }),

  component: BookingPage,
});

const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

function makeReference(seed: string) {
  let h = 2166136261;

  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }

  return `LB-${(Math.abs(h) % 100000).toString().padStart(5, "0")}`;
}

function isBranchClosedNow(hours: string | null | undefined) {
  const range = hours?.match(
    /(\d{1,2}:\d{2}\s*(?:AM|PM))\s*(?:–|—|-|\bto\b)\s*(\d{1,2}:\d{2}\s*(?:AM|PM))/i,
  );
  const toMinutes = (value?: string) => {
    const match = value?.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
    if (!match) return null;
    const hour = Number(match[1]);
    const minute = Number(match[2]);
    if (hour < 1 || hour > 12 || minute > 59) return null;
    return (hour % 12) * 60 + minute + (match[3]!.toUpperCase() === "PM" ? 720 : 0);
  };
  const open = toMinutes(range?.[1]) ?? 600;
  const close = toMinutes(range?.[2]) ?? 1140;
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Karachi",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((item) => item.type === type)?.value ?? 0);
  const now = part("hour") * 60 + part("minute");
  return now < open || now >= close;
}

function BookingPage() {
  const { salonName, tenantSlug } = useSalonBranding();
  const { selectedBranchId, selectBranch } = useSelectedBranch();
  const {
    service: serviceParam,
    branch: branchParam,
    date: dateParam,
    slot: slotParam,
  } = Route.useSearch();
  const navigate = useNavigate({ from: "/booking" });
  const servicesQuery = useQuery({
    queryKey: [...PUBLIC_SERVICES_QUERY_KEY, tenantSlug],
    queryFn: fetchPublicServices,
    staleTime: 60_000,
    refetchInterval: 10_000,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
  });
  const branchesQuery = useQuery({
    queryKey: [...PUBLIC_BRANCHES_QUERY_KEY, tenantSlug],
    queryFn: fetchPublicBranches,
    staleTime: 60_000,
    refetchInterval: PUBLIC_DATA_REFRESH_MS,
  });
  const offersQuery = useQuery({
    queryKey: ["booking-public-offers", tenantSlug],
    queryFn: async () =>
      (
        await apiRequest<{
          data: {
            id: string;
            title: string;
            description: string;
            terms: string;
            gift: string;
            discount_type: "percent" | "fixed" | "deal";
            discount_value: number;
            service_id: string | null;
            image_url: string | null;
            starts_at: string;
            expires_at: string;
          }[];
        }>("/api/public/offers")
      ).data,
    refetchInterval: 10_000,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
  });
  const services = servicesQuery.isError
    ? tenantSlug === "lush-beauty-salon"
      ? FALLBACK_PUBLIC_SERVICES
      : []
    : (servicesQuery.data ?? (tenantSlug === "lush-beauty-salon" ? FALLBACK_PUBLIC_SERVICES : []));
  const branches = branchesQuery.isError
    ? tenantSlug === "lush-beauty-salon"
      ? FALLBACK_PUBLIC_BRANCHES
      : []
    : (branchesQuery.data ?? (tenantSlug === "lush-beauty-salon" ? FALLBACK_PUBLIC_BRANCHES : []));

  const today = new Date();

  const [cursor, setCursor] = useState(new Date(today.getFullYear(), today.getMonth(), 1));

  const [selected, setSelected] = useState<Date>(today);
  const [slot, setSlot] = useState<string | null>(null);
  const [mode, setMode] = useState<"online" | "whatsapp">("online");

  const [serviceId, setServiceId] = useState<string>(
    FALLBACK_PUBLIC_SERVICES.find((service) => service.id === serviceParam)?.id ??
      FALLBACK_PUBLIC_SERVICES[0]!.id,
  );

  const [branchName, setBranchName] = useState<string>(SALON.branches[0]!.name);

  useEffect(() => {
    setServiceId((current) => {
      if (serviceParam && services.some((service) => service.id === serviceParam)) {
        return serviceParam;
      }
      return services.some((service) => service.id === current) ? current : (services[0]?.id ?? "");
    });
  }, [serviceParam, services]);

  useEffect(() => {
    const requestedBranch = branchParam
      ? branches.find((branch) => branch.id === branchParam)
      : undefined;
    if (requestedBranch) {
      if (requestedBranch.name !== branchName) setBranchName(requestedBranch.name);
      if (requestedBranch.id !== selectedBranchId) selectBranch(requestedBranch.id);
      return;
    }
    const sharedBranch = branches.find((branch) => branch.id === selectedBranchId);
    if (sharedBranch && sharedBranch.name !== branchName) {
      setBranchName(sharedBranch.name);
      return;
    }
    if (!branches.some((branch) => branch.name === branchName)) {
      setBranchName(branches[0]?.name ?? "");
      if (branches[0]) selectBranch(branches[0].id);
    }
  }, [branches, branchName, branchParam, selectedBranchId, selectBranch]);

  const selectedBranch =
    branches.find((branch) => branch.name === branchName) ??
    branches[0] ??
    FALLBACK_PUBLIC_BRANCHES[0]!;

  const [plan, setPlan] = useState<PaymentPlan>("advance50");
  const [offerId, setOfferId] = useState("");

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [noSlotsOpen, setNoSlotsOpen] = useState(false);
  const [noSlotsNoticeKey, setNoSlotsNoticeKey] = useState<string | null>(null);
  useEffect(() => {
    let mounted = true;
    const fillCustomerDetails = async () => {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (!session) return;
        const { data } = await apiRequest<{ data: { name: string; phone: string } }>(
          "/api/customer/profile",
        );
        if (mounted) {
          setName((current) => current || data.name || "");
          setPhone((current) => current || data.phone || "");
        }
      } catch {
        // The customer can still enter details manually when profile lookup is unavailable.
      }
    };
    void fillCustomerDetails();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) void fillCustomerDetails();
      else if (mounted) {
        setName("");
        setPhone("");
      }
    });
    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);
  useEffect(() => {
    if (dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam)) {
      const parsed = new Date(`${dateParam}T12:00:00`);
      if (!Number.isNaN(parsed.getTime())) {
        setSelected(parsed);
        setCursor(new Date(parsed.getFullYear(), parsed.getMonth(), 1));
      }
    }
    if (slotParam) setSlot(slotParam);
  }, [dateParam, slotParam]);

  const saveBooking = useServerFn(createBooking);
  const saveCustomerBooking = useServerFn(createCustomerBooking);

  const svc =
    services.find((service) => service.id === serviceId) ??
    services[0] ??
    FALLBACK_PUBLIC_SERVICES[0]!;
  const eligibleOffers = (offersQuery.data ?? []).filter(
    (offer) => !offer.service_id || offer.service_id === svc.id,
  );
  const selectedOffer = eligibleOffers.find((offer) => offer.id === offerId);
  const discountAmount = !selectedOffer
    ? 0
    : selectedOffer.discount_type === "percent"
      ? Math.round((svc.amount * selectedOffer.discount_value) / 100)
      : selectedOffer.discount_type === "fixed"
        ? Math.min(svc.amount, selectedOffer.discount_value)
        : 0;
  const finalAmount = Math.max(0, svc.amount - discountAmount);
  const due = payableAmount(finalAmount, plan);
  useEffect(() => {
    if (offerId && !eligibleOffers.some((offer) => offer.id === offerId)) setOfferId("");
    else if (!offerId && eligibleOffers.length === 1) setOfferId(eligibleOffers[0]!.id);
  }, [eligibleOffers, offerId]);

  const days = useMemo(() => {
    const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);

    const lead = (first.getDay() + 6) % 7;

    const total = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate();

    const cells: (Date | null)[] = Array.from({ length: lead }, () => null);

    for (let d = 1; d <= total; d++) {
      cells.push(new Date(cursor.getFullYear(), cursor.getMonth(), d));
    }

    return cells;
  }, [cursor]);

  const selectedKey = toKey(selected);
  const selectedToday =
    selectedKey ===
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Karachi",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
  const closedForToday = selectedToday && isBranchClosedNow(selectedBranch.hours);
  const availabilityQuery = useQuery({
    queryKey: ["booking-availability", selectedKey, selectedBranch.id, serviceId],
    queryFn: () =>
      apiRequest<{
        slots: { time: string; available: boolean }[];
        nearby_rescue_slots: {
          branch_id: string;
          branch_name: string;
          amount: number;
          slots: { time: string; available: boolean }[];
        }[];
      }>(
        `/api/public/availability?date=${encodeURIComponent(selectedKey)}&branchId=${encodeURIComponent(selectedBranch.id)}&serviceId=${encodeURIComponent(serviceId)}`,
      ),
    enabled: Boolean(selectedBranch.id && serviceId),
    refetchInterval: 30_000,
    refetchIntervalInBackground: false,
  });
  const availableSlots = availabilityQuery.data?.slots ?? [];
  const nearbyRescue = availabilityQuery.data?.nearby_rescue_slots ?? [];
  const summary = {
    open: availableSlots.filter((item) => item.available).length,
    full: availableSlots.length > 0 && availableSlots.every((item) => !item.available),
  };
  useEffect(() => {
    if (
      slot &&
      availabilityQuery.data &&
      !availableSlots.some((item) => item.time === slot && item.available)
    )
      setSlot(null);
  }, [availabilityQuery.data, availableSlots, slot]);
  useEffect(() => {
    if (
      !availabilityQuery.isSuccess ||
      availabilityQuery.isFetching ||
      summary.open > 0 ||
      nearbyRescue.length > 0
    )
      return;
    const key = `${selectedKey}:${selectedBranch.id}`;
    if (noSlotsNoticeKey !== key) {
      setNoSlotsNoticeKey(key);
      setNoSlotsOpen(true);
    }
  }, [
    availabilityQuery.isSuccess,
    availabilityQuery.isFetching,
    summary.open,
    nearbyRescue.length,
    selectedKey,
    selectedBranch.id,
    noSlotsNoticeKey,
  ]);

  const waMessage = `Hi ${salonName}!

Name: ${name || "—"}
Phone: ${phone || "—"}

Branch: ${selectedBranch.name}
Address: ${selectedBranch.address}
Branch Phone: ${selectedBranch.phone}

Service: ${svc.name} (${svc.price})
Date: ${formatLongDate(selected)}
Time: ${slot ?? ""}
${selectedOffer ? `Offer: ${selectedOffer.title} · Discount: ${pkr(discountAmount)}\nFinal total: ${pkr(finalAmount)}\n` : `Total: ${pkr(finalAmount)}\n`}

Please confirm this appointment.`;

  async function submitOnline() {
    if (services.length === 0) {
      return setError("There are no active services available to book right now.");
    }

    if (branches.length === 0) {
      return setError("There are no active branches available to book right now.");
    }

    if (!name.trim()) {
      return setError("Please enter your name.");
    }

    if (!/^[0-9+\s-]{10,}$/.test(phone.trim())) {
      return setError("Please enter a valid phone number.");
    }

    if (!slot) {
      return setError("Please pick a time slot.");
    }

    setError(null);
    setSaving(true);

    const reference = makeReference(`${name}|${phone}|${selectedKey}|${slot}|${serviceId}`);

    let savedTotal = finalAmount;
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const bookingData = {
        tenantSlug: getActiveTenantSlug(),
        reference,
        customerName: name.trim(),
        phone: phone.trim(),
        serviceId,
        offerId: selectedOffer?.id ?? null,
        branchId: selectedBranch.id,
        serviceName: svc.name,
        bookingDate: selectedKey,
        slot,
        plan,
        methodId: "cash",
        methodName: "Payment after confirmation",
        transactionId: "",
        amountDue: due,
        totalAmount: finalAmount,
        branchName: selectedBranch.name,
        branchAddress: selectedBranch.address,
        branchPhone: selectedBranch.phone,
      };
      const result = session
        ? await saveCustomerBooking({ data: bookingData })
        : await saveBooking({ data: bookingData });

      if (!result.ok) {
        setError("We couldn't save your booking. Please try again.");
        return;
      }
      savedTotal = result.totalAmount ?? finalAmount;
    } catch (bookingError) {
      setError(
        bookingError instanceof Error && bookingError.message.trim()
          ? bookingError.message
          : "We couldn't save your booking. Please try again.",
      );
      return;
    } finally {
      setSaving(false);
    }

    navigate({
      to: "/booking/confirmation",
      search: {
        ref: reference,
        name: name.trim(),
        phone: phone.trim(),
        serviceId,
        serviceName: svc.name,
        servicePrice: svc.price,
        serviceAmount: savedTotal,
        date: selected.toISOString(),
        slot,
        plan,
        methodId: "cash",
        txId: "",
        branchName: selectedBranch.name,
        branchAddress: selectedBranch.address,
        branchPhone: selectedBranch.phone,
      },
    });
  }

  return (
    <section className="mx-auto page-shell py-14">
      {/* Page Heading */}

      <div className="text-center">
        <p className="font-script text-3xl text-primary">Reserve Your Seat</p>

        <h1 className="mt-2 text-4xl">Booking Calendar</h1>

        <p className="mx-auto mt-4 max-w-2xl text-muted-foreground">
          Choose your preferred branch, pick a date and time, then either pay online with EasyPaisa,
          JazzCash, bank transfer or cash — or confirm on WhatsApp. Open {SALON.hours}.
        </p>

        <Link
          to="/booking-assistant"
          className="mx-auto mt-6 inline-flex items-center gap-2 rounded-full border border-[#D9E3D8] bg-[#F7F9F5] px-5 py-3 text-sm font-semibold !text-[#173529] transition hover:border-[#29483D] hover:bg-[#EEF3EC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
        >
          <Sparkles className="size-4" /> Book by text with our assistant
        </Link>
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-[1.05fr_1fr]">
        {/* Calendar */}

        <div className="h-fit rounded-2xl border border-border bg-card p-5 md:p-7">
          <div className="flex items-center justify-between">
            <button
              type="button"
              aria-label="Previous month"
              onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}
              className="inline-flex size-10 items-center justify-center rounded-full border border-border"
            >
              <ChevronLeft className="size-4" />
            </button>

            <h2 className="text-xl">
              {cursor.toLocaleDateString("en-GB", {
                month: "long",
                year: "numeric",
              })}
            </h2>

            <button
              type="button"
              aria-label="Next month"
              onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}
              className="inline-flex size-10 items-center justify-center rounded-full border border-border"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>

          <div className="mt-5 grid grid-cols-7 gap-1 text-center text-xs text-muted-foreground">
            {WEEKDAYS.map((w) => (
              <div key={w} className="py-1">
                {w}
              </div>
            ))}
          </div>

          <div className="mt-1 grid grid-cols-7 gap-1">
            {days.map((d, i) => {
              if (!d) return <div key={`e${i}`} />;

              const past = isPastDay(d);
              const isSelected = toKey(d) === selectedKey;
              const full = false;

              return (
                <button
                  key={toKey(d)}
                  type="button"
                  disabled={past || full}
                  onClick={() => {
                    setSelected(d);
                    setSlot(null);
                  }}
                  aria-label={`${formatLongDate(d)} — ${
                    past ? "past" : full ? "fully booked" : "choose date"
                  }`}
                  className={[
                    "relative flex aspect-square flex-col items-center justify-center rounded-xl text-sm transition-colors",
                    isSelected
                      ? "bg-primary text-primary-foreground"
                      : past || full
                        ? "cursor-not-allowed text-muted-foreground/50 line-through"
                        : "hover:bg-accent",
                  ].join(" ")}
                >
                  {d.getDate()}
                </button>
              );
            })}
          </div>

          <div className="mt-5 flex flex-wrap gap-4 border-t border-border pt-4 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-2">
              <span className="size-2 rounded-full bg-whatsapp" />
              Available
            </span>

            <span className="inline-flex items-center gap-2">
              <span className="size-2 rounded-full bg-gold" />
              Filling fast
            </span>

            <span className="inline-flex items-center gap-2">
              <span className="size-2 rounded-full bg-muted-foreground/40" />
              Fully booked
            </span>
          </div>

          <div className="mt-6 border-t border-border pt-5">
            <p className="inline-flex items-center gap-2 text-sm text-muted-foreground">
              <CalendarDays className="size-4 text-primary" aria-hidden />
              {formatLongDate(selected)} ·{" "}
              {availabilityQuery.isLoading
                ? "Loading availability"
                : `${summary.open} of ${availableSlots.length} slots open`}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {selectedBranch.name} hours: {selectedBranch.hours}
            </p>

            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              {availableSlots.map(({ time: t, available }) => {
                const disabled = !available;
                const active = slot === t;

                return (
                  <button
                    key={t}
                    type="button"
                    disabled={disabled}
                    onClick={() => setSlot(t)}
                    className={[
                      "flex min-h-12 items-center justify-between rounded-xl border px-4 text-sm transition-colors",
                      active
                        ? "border-primary bg-primary text-primary-foreground"
                        : disabled
                          ? "cursor-not-allowed border-border bg-muted text-muted-foreground"
                          : "border-border hover:border-primary",
                    ].join(" ")}
                  >
                    <span className="inline-flex items-center gap-2">
                      <Clock className="size-4" aria-hidden />
                      {t}
                    </span>

                    <span className="text-xs">{available ? "Available" : "Booked"}</span>
                  </button>
                );
              })}
              {summary.open === 0 && nearbyRescue.length > 0 && (
                <div className="mt-4 rounded-2xl border border-primary/30 bg-primary/5 p-4">
                  <p className="font-medium">Available at a nearby branch</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Same service and price. Tap a slot to switch branch.
                  </p>
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {nearbyRescue.flatMap((option) =>
                      option.slots.map((nearbySlot) => (
                        <button
                          key={`${option.branch_id}-${nearbySlot.time}`}
                          type="button"
                          onClick={() => {
                            setBranchName(option.branch_name);
                            selectBranch(option.branch_id);
                            setSlot(nearbySlot.time);
                            setNoSlotsOpen(false);
                          }}
                          className="rounded-xl border border-border bg-background p-3 text-left hover:border-primary"
                        >
                          <span className="block text-sm font-semibold">
                            {option.branch_name} · {nearbySlot.time}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            Same service · {pkr(option.amount)}
                          </span>
                        </button>
                      )),
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Booking Details */}

        <div className="rounded-2xl border border-border bg-card p-5 md:p-7">
          <div className="grid grid-cols-2 gap-2 rounded-full bg-muted p-1" role="tablist">
            {(
              [
                ["online", "Book & pay online", CreditCard],
                ["whatsapp", "Book on WhatsApp", MessageCircle],
              ] as const
            ).map(([id, label, Icon]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={mode === id}
                onClick={() => setMode(id)}
                className={[
                  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-3 text-sm font-medium transition-colors",
                  mode === id
                    ? "bg-background text-foreground shadow-soft"
                    : "text-muted-foreground",
                ].join(" ")}
              >
                <Icon className="size-4" aria-hidden />
                {label}
              </button>
            ))}
          </div>

          {/* Shared Details */}

          <div className="mt-6 space-y-4">
            {/* Branch Selection */}

            <label className="block text-sm">
              Select Salon Branch
              <select
                value={branchName}
                onChange={(e) => {
                  setBranchName(e.target.value);
                  const branch = branches.find((item) => item.name === e.target.value);
                  if (branch) selectBranch(branch.id);
                }}
                className="mt-1 w-full min-h-11 rounded-xl border border-input bg-background px-4 text-sm outline-none focus:border-primary"
              >
                {branches.length === 0 && <option value="">No active branches available</option>}
                {branches.map((branch) => (
                  <option key={branch.name} value={branch.name}>
                    {branch.name}
                  </option>
                ))}
              </select>
              <span className="mt-2 block text-xs text-muted-foreground">
                <MapPinIcon />
                {selectedBranch.address}
              </span>
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(selectedBranch.address)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex items-center gap-1 text-xs text-primary hover:underline"
              >
                <Navigation className="size-3" />
                Get branch directions
              </a>
            </label>

            <label className="block text-sm">
              Your name
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Ayesha"
                className="mt-1 w-full min-h-11 rounded-xl border border-input bg-background px-4 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-ring/30"
              />
            </label>

            <label className="block text-sm">
              WhatsApp number
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="03XX XXXXXXX"
                inputMode="tel"
                className="mt-1 w-full min-h-11 rounded-xl border border-input bg-background px-4 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-ring/30"
              />
            </label>

            <label className="block text-sm">
              Service
              <select
                value={serviceId}
                onChange={(e) => setServiceId(e.target.value)}
                className="mt-1 w-full min-h-11 rounded-xl border border-input bg-background px-4 text-sm outline-none focus:border-primary"
              >
                {services.length === 0 && <option value="">No active services available</option>}
                {services.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} — {s.price}
                  </option>
                ))}
              </select>
            </label>

            {eligibleOffers.length > 0 && (
              <div className="rounded-xl border border-primary/20 bg-primary/5 p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-medium">Offers & deals</p>
                  {offerId && (
                    <button
                      type="button"
                      className="text-xs text-primary underline"
                      onClick={() => setOfferId("")}
                    >
                      Remove
                    </button>
                  )}
                </div>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {eligibleOffers.map((offer) => {
                    const benefit =
                      offer.discount_type === "percent"
                        ? `${offer.discount_value}% off`
                        : offer.discount_type === "fixed"
                          ? `${pkr(offer.discount_value)} off`
                          : offer.gift;
                    return (
                      <button
                        key={offer.id}
                        type="button"
                        onClick={() => setOfferId(offer.id)}
                        className={`rounded-xl border p-3 text-left text-sm ${offerId === offer.id ? "border-primary bg-primary/10" : "border-border bg-background"}`}
                      >
                        {offer.image_url && (
                          <img
                            src={offer.image_url}
                            alt={`${offer.title} offer`}
                            className="mb-3 h-28 w-full rounded-lg object-cover"
                          />
                        )}
                        <span className="block font-semibold">
                          {offer.title} · {benefit}
                        </span>
                        <span className="mt-1 block text-xs font-medium">
                          {offer.service_id
                            ? `Service: ${svc.name}`
                            : "Available on all active services"}
                        </span>
                        <span className="mt-1 block text-xs text-muted-foreground">
                          {[
                            offer.description,
                            `Valid ${new Date(offer.starts_at).toLocaleDateString()} – ${new Date(offer.expires_at).toLocaleString()}`,
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </span>
                        {offer.terms && (
                          <span className="mt-2 block whitespace-pre-wrap text-xs text-muted-foreground">
                            Terms: {offer.terms}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
                {selectedOffer && (
                  <p className="mt-3 text-sm">
                    Applied: {selectedOffer.title} · Discount: {pkr(discountAmount)} · New total:{" "}
                    <strong>{pkr(finalAmount)}</strong>
                  </p>
                )}
              </div>
            )}
          </div>

          {/* WhatsApp Booking */}

          {mode === "whatsapp" ? (
            <div className="mt-6">
              <p className="text-sm text-muted-foreground">
                Send us your details on WhatsApp and our team replies with confirmation, usually
                within 15 minutes during salon hours. No online payment needed.
              </p>

              <div className="mt-5 flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={!slot}
                  onClick={() => {
                    if (slot) window.open(waLink(waMessage), "_blank", "noopener,noreferrer");
                  }}
                  className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full bg-whatsapp px-6 text-sm font-medium text-whatsapp-foreground disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <MessageCircle className="size-4" aria-hidden />
                  Confirm on WhatsApp
                </button>

                <a
                  href={selectedBranch.phoneHref}
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-primary px-6 text-sm font-medium"
                >
                  <Phone className="size-4" aria-hidden />
                  Call Branch
                </a>
              </div>

              {!slot && (
                <p className="mt-3 text-sm font-medium text-destructive">
                  Choose an available date and time slot before continuing to WhatsApp.
                </p>
              )}

              <p className="mt-3 text-xs text-muted-foreground">
                Slots shown are indicative — our team confirms the final timing on WhatsApp.
              </p>
            </div>
          ) : (
            <div className="mt-6">
              <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 text-sm">
                <p className="inline-flex items-center gap-2 font-medium">
                  <BadgeCheck className="size-4 text-primary" />
                  Payment is locked until the branch confirms your slot.
                </p>
                <p className="mt-2 text-xs text-muted-foreground">
                  Your booking request is free to submit. Once the salon confirms the branch and
                  time, your account will show the available payment methods and amount.
                </p>
                <p className="mt-3 font-medium">Original price: {pkr(svc.amount)}</p>
                {selectedOffer && (
                  <p className="mt-1 font-medium text-primary">
                    {selectedOffer.title}: −{pkr(discountAmount)}
                  </p>
                )}
                <p className="mt-1 text-base font-semibold">Your total: {pkr(finalAmount)}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  After branch confirmation, advance due: {pkr(due)} (
                  {plan === "advance50"
                    ? "50% advance"
                    : plan === "full"
                      ? "full payment"
                      : "pay at salon"}
                  ).
                </p>
              </div>

              {error && <p className="mt-4 text-sm text-destructive">{error}</p>}

              <button
                type="button"
                disabled={saving}
                onClick={() => void submitOnline()}
                className="mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-6 text-sm font-medium text-primary-foreground transition-transform hover:scale-[1.01] disabled:opacity-60"
              >
                <CreditCard className="size-4" aria-hidden />

                {saving ? "Saving booking…" : "Request booking confirmation"}
              </button>

              <p className="mt-3 text-xs text-muted-foreground">
                The branch will confirm your slot first. Payment options unlock after confirmation.
              </p>
            </div>
          )}
        </div>
      </div>
      <Dialog open={noSlotsOpen} onOpenChange={setNoSlotsOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {selectedToday
                ? closedForToday
                  ? "Sorry, we're closed for now"
                  : "No slots available today"
                : "No slots available"}
            </DialogTitle>
            <DialogDescription>
              {selectedToday
                ? closedForToday
                  ? `${selectedBranch.name} is currently closed. Office hours: ${selectedBranch.hours || "Daily 10:00 AM – 7:00 PM"}. Please select tomorrow or another suitable day.`
                  : `There are no more available time slots today at ${selectedBranch.name}. Please choose another date or branch.`
                : `There are no available time slots on ${formatLongDate(selected)} at ${selectedBranch.name}. Please choose another date or branch.`}
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-wrap gap-2">
            {closedForToday && (
              <button
                type="button"
                onClick={() => {
                  const next = new Date(`${selectedKey}T12:00:00`);
                  next.setDate(next.getDate() + 1);
                  setSelected(next);
                  setCursor(new Date(next.getFullYear(), next.getMonth(), 1));
                  setSlot(null);
                  setNoSlotsOpen(false);
                }}
                className="min-h-11 rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground"
              >
                Choose tomorrow
              </button>
            )}
            <button
              type="button"
              onClick={() => setNoSlotsOpen(false)}
              className="min-h-11 rounded-full border border-border px-5 text-sm font-medium"
            >
              Choose another day
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}

function MapPinIcon() {
  return (
    <span className="mr-1 inline-block">
      <Navigation className="inline size-3" aria-hidden />
    </span>
  );
}
