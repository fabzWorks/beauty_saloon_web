import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import {
  CheckCircle2,
  Copy,
  CalendarDays,
  Clock,
  CreditCard,
  Download,
  MessageCircle,
  Phone,
  MapPin,
  ArrowLeft,
} from "lucide-react";
import { downloadReceipt } from "@/features/booking/model/receipt";

import { SALON, waLink } from "@/features/salon/model/config";
import { ALL_SERVICES } from "@/features/catalog/model/services";
import { PAYMENT_METHODS, PAYMENT_PLANS, payableAmount, pkr } from "@/features/booking/model/payments";
import type { PaymentPlan } from "@/features/booking/model/payments";
import { formatLongDate } from "@/features/booking/model/calendar";

export const Route = createFileRoute("/booking_/confirmation")({
  validateSearch: (search: Record<string, unknown>) => {
    return {
      ref: typeof search["ref"] === "string" ? search["ref"] : "",
      name: typeof search["name"] === "string" ? search["name"] : "",
      phone: typeof search["phone"] === "string" ? search["phone"] : "",
      serviceId: typeof search["serviceId"] === "string" ? search["serviceId"] : "",
      serviceName: typeof search["serviceName"] === "string" ? search["serviceName"] : "",
      servicePrice: typeof search["servicePrice"] === "string" ? search["servicePrice"] : "",
      serviceAmount: (() => {
        const value = search["serviceAmount"];
        const amount = typeof value === "string" || typeof value === "number"
          ? Number(value)
          : NaN;
        return Number.isFinite(amount) ? amount : null;
      })(),
      date: typeof search["date"] === "string" ? search["date"] : "",
      slot: typeof search["slot"] === "string" ? search["slot"] : "",
      plan: typeof search["plan"] === "string" ? (search["plan"] as PaymentPlan) : "advance50",
      methodId: typeof search["methodId"] === "string" ? search["methodId"] : "",
      txId: typeof search["txId"] === "string" ? search["txId"] : "",
      branchName: typeof search["branchName"] === "string" ? search["branchName"] : "",
      branchAddress: typeof search["branchAddress"] === "string" ? search["branchAddress"] : "",
      branchPhone: typeof search["branchPhone"] === "string" ? search["branchPhone"] : "",
    };
  },

  head: () => ({
    meta: [
      {
        title: "Booking Confirmed | Lush Beauty Salon Rawalpindi",
      },
      {
        name: "description",
        content:
          "Your booking request at Lush Beauty Salon, Commercial Market Rawalpindi has been received. Send the receipt on WhatsApp to confirm.",
      },
      {
        property: "og:title",
        content: "Booking Confirmed | Lush Beauty Salon Rawalpindi",
      },

      {
        property: "og:description",
        content:
          "Your booking request at Lush Beauty Salon, Commercial Market Rawalpindi has been received. Send the receipt on WhatsApp to confirm.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "/booking/confirmation" }],
  }),

  component: BookingConfirmationPage,
});

function BookingConfirmationPage() {
  const search = Route.useSearch();
  const [copied, setCopied] = useState(false);

  const catalogService = ALL_SERVICES.find((service) => service.id === search.serviceId);
  const serviceName = search.serviceName || catalogService?.name || "";
  const servicePrice = search.servicePrice || catalogService?.price || "";
  const serviceAmount = search.serviceAmount ?? catalogService?.amount ?? 0;
  const plan = PAYMENT_PLANS.find((p) => p.id === search.plan) ?? PAYMENT_PLANS[0]!;
  const method = PAYMENT_METHODS.find((m) => m.id === search.methodId) ?? PAYMENT_METHODS[0]!;

  const dateObj = new Date(search.date);
  const dateDisplay = !isNaN(dateObj.getTime()) ? formatLongDate(dateObj) : search.date;
  const due = payableAmount(serviceAmount, search.plan);

  const defaultBranch = SALON.branches[0]!;
  const matchedBranch =
    SALON.branches.find((branch) => branch.name === search.branchName) ??
    defaultBranch;
  const branchName = search.branchName || matchedBranch.name;
  const branchAddress = search.branchAddress || matchedBranch.address;
  const branchPhone = search.branchPhone || matchedBranch.phone;
  const branchPhoneHref = matchedBranch.phoneHref || SALON.phonePrimaryHref;
  const branchDirections = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(branchAddress)}`;

  const whatsAppMessage = `Hi Lush Beauty Salon! Booking ${search.ref}
Name: ${search.name}
Phone: ${search.phone}
Branch: ${branchName}
Branch address: ${branchAddress}
Branch phone: ${branchPhone}
Service: ${serviceName ? `${serviceName} (${servicePrice})` : "—"}
Date: ${dateDisplay}
Time: ${search.slot || "flexible"}
Payment: ${plan.label} via ${method.name}
Amount paid now: ${search.plan === "onplace" ? "Rs. 0 (pay on place)" : pkr(due)}
Transaction ID: ${search.txId || "—"}

Please confirm my appointment.`;

  const hasDetails = search.ref && search.name && serviceName;

  return (
    <section className="mx-auto max-w-3xl px-4 py-14">
      <Link
        to="/booking"
        className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-primary"
      >
        <ArrowLeft className="size-4" aria-hidden />
        Back to booking
      </Link>

      <div className="mt-6 rounded-2xl border border-border bg-card p-6 md:p-10">
        <div className="text-center">
          <span className="inline-flex size-16 items-center justify-center rounded-full bg-whatsapp/10">
            <CheckCircle2 className="size-8 text-whatsapp" aria-hidden />
          </span>
          <h1 className="mt-5 text-2xl font-medium md:text-3xl">Booking request received</h1>
          <p className="mx-auto mt-2 max-w-md text-muted-foreground">
            {hasDetails
              ? "We've prepared your booking details. Send them to us on WhatsApp and our team will confirm your slot."
              : "Some booking details are missing. Please return to the booking page and try again."}
          </p>
        </div>

        {hasDetails && (
          <>
            <div className="mt-8 rounded-2xl border border-primary/30 bg-accent/40 p-5 md:p-6">
              <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
                <div>
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">Booking reference</p>
                  <p className="mt-1 text-3xl font-semibold tracking-tight text-primary">{search.ref}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard?.writeText(search.ref);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 2000);
                  }}
                  className="inline-flex items-center gap-2 rounded-full border border-primary px-4 py-2 text-sm font-medium transition-colors hover:bg-accent"
                >
                  <Copy className="size-4" aria-hidden />
                  {copied ? "Copied" : "Copy reference"}
                </button>
              </div>
            </div>

            <div className="mt-6 rounded-2xl border border-border bg-muted/30 p-5 md:p-6">
              <h2 className="text-lg font-medium">Booking summary</h2>
              <dl className="mt-4 grid gap-3 text-sm">
                <div className="flex items-start justify-between gap-4">
                  <dt className="inline-flex items-center gap-2 text-muted-foreground">
                    <span className="inline-flex size-6 items-center justify-center rounded-full bg-primary/10">
                      <MapPin className="size-3 text-primary" aria-hidden />
                    </span>
                    Branch
                  </dt>
                  <dd className="text-right font-medium">{branchName}</dd>
                </div>
                <div className="flex items-start justify-between gap-4">
                  <dt className="text-muted-foreground">Branch address</dt>
                  <dd className="max-w-[65%] text-right font-medium">{branchAddress}</dd>
                </div>
                <div className="flex items-start justify-between gap-4">
                  <dt className="text-muted-foreground">Branch phone</dt>
                  <dd className="text-right font-medium">{branchPhone}</dd>
                </div>
                <div className="flex items-start justify-between gap-4">
                  <dt className="inline-flex items-center gap-2 text-muted-foreground">
                    <span className="inline-flex size-6 items-center justify-center rounded-full bg-primary/10">
                      <CreditCard className="size-3 text-primary" aria-hidden />
                    </span>
                    Service
                  </dt>
                  <dd className="text-right font-medium">{serviceName}</dd>
                </div>
                <div className="flex items-start justify-between gap-4">
                  <dt className="inline-flex items-center gap-2 text-muted-foreground">
                    <span className="inline-flex size-6 items-center justify-center rounded-full bg-primary/10">
                      <CalendarDays className="size-3 text-primary" aria-hidden />
                    </span>
                    Date
                  </dt>
                  <dd className="text-right font-medium">{dateDisplay}</dd>
                </div>
                <div className="flex items-start justify-between gap-4">
                  <dt className="inline-flex items-center gap-2 text-muted-foreground">
                    <span className="inline-flex size-6 items-center justify-center rounded-full bg-primary/10">
                      <Clock className="size-3 text-primary" aria-hidden />
                    </span>
                    Time
                  </dt>
                  <dd className="text-right font-medium">{search.slot || "Flexible"}</dd>
                </div>
                <div className="flex items-start justify-between gap-4">
                  <dt className="inline-flex items-center gap-2 text-muted-foreground">Payment plan</dt>
                  <dd className="text-right font-medium">{plan.label}</dd>
                </div>
                <div className="flex items-start justify-between gap-4">
                  <dt className="inline-flex items-center gap-2 text-muted-foreground">Payment method</dt>
                  <dd className="text-right font-medium">{method.name}</dd>
                </div>
                {search.txId && (
                  <div className="flex items-start justify-between gap-4">
                    <dt className="inline-flex items-center gap-2 text-muted-foreground">Transaction ID</dt>
                    <dd className="text-right font-medium">{search.txId}</dd>
                  </div>
                )}
                <div className="mt-2 border-t border-border pt-3">
                  <div className="flex items-start justify-between gap-4 text-base">
                    <dt className="font-medium text-muted-foreground">Amount paid now</dt>
                    <dd className="text-right font-semibold text-primary">
                      {search.plan === "onplace" ? "Rs. 0 (pay on place)" : pkr(due)}
                    </dd>
                  </div>
                  <div className="mt-2 flex items-start justify-between gap-4 text-sm">
                    <dt className="text-muted-foreground">Balance at salon</dt>
                    <dd className="text-right font-medium">{pkr(serviceAmount - due)}</dd>
                  </div>
                </div>
              </dl>
            </div>

            <div className="mt-6 rounded-2xl border border-border bg-muted/30 p-5 md:p-6">
              <h2 className="text-lg font-medium">Next step</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Tap the button below to send your booking details to us on WhatsApp. Our team usually
                confirms within 15 minutes during salon hours.
              </p>
              <a
                href={waLink(whatsAppMessage)}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-whatsapp px-6 text-sm font-medium text-whatsapp-foreground transition-transform hover:scale-[1.01]"
              >
                <MessageCircle className="size-4" aria-hidden />
                Send booking to WhatsApp
              </a>
              <button
                type="button"
                onClick={() =>
                  downloadReceipt({
                    reference: search.ref,
                    name: search.name,
                    phone: search.phone,
                    service: serviceName,
                    date: dateDisplay,
                    slot: search.slot,
                    plan: plan.label,
                    method: method.name,
                    transactionId: search.txId,
                    paidNow: search.plan === "onplace" ? "Rs. 0 (pay on place)" : pkr(due),
                    balance: pkr(serviceAmount - due),
                    total: pkr(serviceAmount),
                  })
                }
                className="mt-3 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full border border-primary px-6 text-sm font-medium transition-colors hover:bg-accent"
              >
                <Download className="size-4" aria-hidden />
                Download receipt (PDF)
              </button>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <a
                  href={branchPhoneHref}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-primary px-5 text-sm font-medium transition-colors hover:bg-accent"
                >
                  <Phone className="size-4" aria-hidden />
                  Call salon
                </a>
                <a
                  href={branchDirections}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-primary px-5 text-sm font-medium transition-colors hover:bg-accent"
                >
                  <MapPin className="size-4" aria-hidden />
                  Get directions
                </a>
              </div>
            </div>

            <div className="mt-6 text-center text-xs text-muted-foreground">
              <p>
                <strong>Selected branch:</strong> {branchName}<br />
                <strong>Salon address:</strong> {branchAddress}
              </p>
              <p className="mt-1">Open {SALON.hours}</p>
            </div>
          </>
        )}

        {!hasDetails && (
          <div className="mt-8 text-center">
            <Link
              to="/booking"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-primary px-6 text-sm font-medium text-primary-foreground"
            >
              Start a new booking
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
