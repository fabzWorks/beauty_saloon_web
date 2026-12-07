
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import {
  Clock,
  Facebook,
  Instagram,
  Mail,
  MapPin,
  Navigation,
  Phone,
  Send,
} from "lucide-react";

import { SALON, waLink } from "@/lib/salon";
import { CallButton } from "@/components/site/WhatsAppButton";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      {
        title: "Contact & Locations | Lush Beauty Salon Rawalpindi",
      },
      {
        name: "description",
        content:
          "Contact Lush Beauty Salon. Find our Commercial Market, Bahria Town and PWD branches. Call or WhatsApp us to book an appointment.",
      },
      {
        property: "og:title",
        content: "Contact Lush Beauty Salon Rawalpindi",
      },
      {
        property: "og:description",
        content:
          "Find all Lush Beauty Salon branches, contact numbers and booking information.",
      },
      { property: "og:url", content: "/contact" },
      { property: "og:type", content: "website" },
    ],
    links: [{ rel: "canonical", href: "/contact" }],
  }),

  component: ContactPage,
});

const SERVICES = [
  "Bridal Makeup",
  "Engagement / Walima / Mehndi",
  "Party Makeup",
  "Hair Styling or Treatment",
  "Facial / Skincare",
  "Other",
];

function ContactPage() {
  const [form, setForm] = useState({
    name: "",
    phone: "",
    service: SERVICES[0]!,
    date: "",
    message: "",
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    const text = `Hi Lush Beauty Salon!
Name: ${form.name}
Phone: ${form.phone}
Service: ${form.service}
Preferred date: ${form.date}
${form.message}`;

    window.open(
      waLink(text),
      "_blank",
      "noopener,noreferrer"
    );
  }

  const field =
    "mt-1 w-full min-h-11 rounded-xl border border-input bg-card px-4 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-ring/30";

  return (
    <section className="mx-auto page-shell py-14">
      {/* Page Heading */}
      <div className="text-center">
        <p className="font-script text-3xl text-primary">
          Say Hello
        </p>

        <h1 className="mt-2 text-4xl">
          Contact &amp; Location
        </h1>

        <p className="mx-auto mt-4 max-w-2xl text-muted-foreground">
          Send us your booking details and we'll confirm on
          WhatsApp — usually within the hour during salon timings.
        </p>
      </div>

      <div className="mt-12 grid gap-8 md:grid-cols-2">

        {/* Booking Form */}
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-border bg-card p-6 md:p-8"
        >
          <h2 className="text-2xl">
            Request a Booking
          </h2>

          <div className="mt-5 space-y-4">

            <label className="block text-sm">
              Name

              <input
                required
                value={form.name}
                onChange={(e) =>
                  setForm({ ...form, name: e.target.value })
                }
                className={field}
                placeholder="Your full name"
              />
            </label>

            <label className="block text-sm">
              Phone

              <input
                required
                type="tel"
                value={form.phone}
                onChange={(e) =>
                  setForm({ ...form, phone: e.target.value })
                }
                className={field}
                placeholder="03XX XXXXXXX"
              />
            </label>

            <label className="block text-sm">
              Service

              <select
                value={form.service}
                onChange={(e) =>
                  setForm({ ...form, service: e.target.value })
                }
                className={field}
              >
                {SERVICES.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>

            <label className="block text-sm">
              Preferred date

              <input
                type="date"
                value={form.date}
                onChange={(e) =>
                  setForm({ ...form, date: e.target.value })
                }
                className={field}
              />
            </label>

            <label className="block text-sm">
              Message

              <textarea
                rows={4}
                value={form.message}
                onChange={(e) =>
                  setForm({ ...form, message: e.target.value })
                }
                className={field}
                placeholder="Tell us about your event or look"
              />
            </label>
          </div>

          <button
            type="submit"
            className="mt-6 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-whatsapp px-6 text-sm font-medium text-whatsapp-foreground"
          >
            <Send className="size-4" aria-hidden />
            Send via WhatsApp
          </button>

          <p className="mt-3 text-xs text-muted-foreground">
            We never share your details with anyone.
          </p>
        </form>

        {/* Contact Information */}
        <div className="space-y-6">

          {/* Salon Details */}
          <div className="rounded-2xl border border-border bg-card p-6">
            <h2 className="text-2xl">
              Salon Details
            </h2>

            <ul className="mt-4 space-y-3 text-sm text-muted-foreground">

              <li className="flex gap-3">
                <MapPin className="mt-0.5 size-4 shrink-0 text-primary" />
                {SALON.address}
              </li>

              <li className="flex gap-3">
                <Phone className="mt-0.5 size-4 shrink-0 text-primary" />

                <span>
                  <a
                    href={SALON.phonePrimaryHref}
                    className="hover:text-foreground"
                  >
                    {SALON.phonePrimary}
                  </a>

                  {" · "}

                  <a
                    href={SALON.phoneSecondaryHref}
                    className="hover:text-foreground"
                  >
                    {SALON.phoneSecondary}
                  </a>
                </span>
              </li>

              <li className="flex gap-3">
                <Mail className="mt-0.5 size-4 shrink-0 text-primary" />
                {SALON.email}
              </li>

              <li className="flex gap-3">
                <Clock className="mt-0.5 size-4 shrink-0 text-primary" />
                {SALON.hours}
              </li>
            </ul>

            <div className="mt-5 flex flex-wrap gap-3">
              <CallButton />

              <a
                href={SALON.mapDirections}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-6 text-sm font-medium text-primary-foreground"
              >
                <Navigation className="size-4" aria-hidden />
                Get Directions
              </a>
            </div>

            {/* Social Links */}
            <div className="mt-5 flex gap-3">
              <a
                href={SALON.social.instagram}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="inline-flex size-11 items-center justify-center rounded-full border border-border"
              >
                <Instagram className="size-4" />
              </a>

              <a
                href={SALON.social.facebook}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook"
                className="inline-flex size-11 items-center justify-center rounded-full border border-border"
              >
                <Facebook className="size-4" />
              </a>
            </div>
          </div>

          {/* All Branches */}
          <div className="rounded-2xl border border-border bg-card p-6">

            <div className="mb-6">
              <p className="font-script text-2xl text-primary">
                Our Locations
              </p>

              <h2 className="mt-1 text-2xl">
                Visit Our Branches
              </h2>

              <p className="mt-2 text-sm text-muted-foreground">
                Choose your nearest Lush Beauty Salon branch.
              </p>
            </div>

            <div className="space-y-4">
              {SALON.branches.map((branch, index) => {

                const directionsUrl =
                  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(branch.address)}`;

                return (
                  <div
                    key={branch.name}
                    className="rounded-xl border border-border p-5 transition-colors hover:border-primary/50"
                  >
                    <div className="flex items-start gap-3">

                      {/* Branch Number */}
                      <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 font-semibold text-primary">
                        {index + 1}
                      </div>

                      <div className="min-w-0 flex-1">

                        <h3 className="text-lg font-semibold">
                          {branch.name}
                        </h3>

                        {/* Address */}
                        <p className="mt-2 flex gap-2 text-sm text-muted-foreground">
                          <MapPin className="mt-0.5 size-4 shrink-0 text-primary" />
                          <span>{branch.address}</span>
                        </p>

                        {/* Phone */}
                        <a
                          href={branch.phoneHref}
                          className="mt-3 inline-flex items-center gap-2 text-sm font-medium hover:text-primary"
                        >
                          <Phone className="size-4 text-primary" />
                          {branch.phone}
                        </a>

                        {/* Directions */}
                        <div className="mt-4">
                          <a
                            href={directionsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-10 items-center gap-2 rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
                          >
                            <Navigation className="size-4" />
                            Get Directions
                          </a>
                        </div>

                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Main Branch Map */}
          <iframe
            title="Map to Lush Beauty Salon, Commercial Market Rawalpindi"
            src={SALON.mapEmbed}
            loading="lazy"
            className="h-72 w-full rounded-2xl border border-border"
            referrerPolicy="no-referrer-when-downgrade"
          />

          <p className="text-sm text-muted-foreground">
            Landmark: near Commercial Market Mosque, B-Block
            Satellite Town. Street parking available.
          </p>

        </div>
      </div>
    </section>
  );
}
