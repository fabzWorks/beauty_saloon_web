
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Clock,
  Facebook,
  Instagram,
  Mail,
  MapPin,
  Navigation,
  Phone,
  Send,
  CheckCircle2,
} from "lucide-react";

import { SALON, waLink } from "@/features/salon/model/config";
import { useSelectedBranch } from "@/features/salon/model/SelectedBranchProvider";
import {
  FALLBACK_PUBLIC_BRANCHES,
  fetchPublicBranches,
  PUBLIC_BRANCHES_QUERY_KEY,
} from "@/features/salon/api/public-branches";
import {
  fetchPublicServices,
  PUBLIC_SERVICES_QUERY_KEY,
} from "@/features/catalog/api/public-services";
import { useSalonBranding } from "@/features/salon/model/useSalonBranding";
import { PUBLIC_DATA_REFRESH_MS } from "@/infrastructure/api/client";
import { apiRequest } from "@/infrastructure/api/client";
import { supabase } from "@/infrastructure/supabase/client";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      {
        title:
          "Contact & Location | Lush Beauty Salon Commercial Market Rawalpindi",
      },
      {
        name: "description",
        content:
          "Call +92 333 5677334 or WhatsApp us to book. Find Lush Beauty Salon at Commercial Market Road, Satellite Town, Rawalpindi. Open daily 10 AM – 7 PM.",
      },
      {
        property: "og:title",
        content: "Contact Lush Beauty Salon Rawalpindi",
      },
      {
        property: "og:description",
        content:
          "Address, phone, WhatsApp booking and map for our three branches.",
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
  const { salonName, tenantSlug } = useSalonBranding();
  const { selectedBranchId, selectBranch: saveSelectedBranch } = useSelectedBranch();
  const branchesQuery = useQuery({
    queryKey: [...PUBLIC_BRANCHES_QUERY_KEY, tenantSlug],
    queryFn: fetchPublicBranches,
    staleTime: 60_000,
    refetchInterval: PUBLIC_DATA_REFRESH_MS,
  });
  const servicesQuery = useQuery({
    queryKey: [...PUBLIC_SERVICES_QUERY_KEY, tenantSlug],
    queryFn: fetchPublicServices,
    staleTime: 60_000,
    refetchInterval: PUBLIC_DATA_REFRESH_MS,
  });
  const branches = branchesQuery.isError
    ? FALLBACK_PUBLIC_BRANCHES
    : branchesQuery.data ?? FALLBACK_PUBLIC_BRANCHES;
  const services = servicesQuery.isError
    ? SERVICES
    : servicesQuery.data
      ? [...new Set([...servicesQuery.data.map((service) => service.name), "Other"])]
      : SERVICES;

  const [selectedBranchName, setSelectedBranchName] = useState<string>(
    SALON.branches[0]!.name,
  );

  const selectedBranch =
    branches.find((branch) => branch.id === selectedBranchId) ?? branches.find(
      (branch) => branch.name === selectedBranchName,
    ) ?? branches[0] ?? FALLBACK_PUBLIC_BRANCHES[0]!;

  const [form, setForm] = useState<{
    name: string;
    phone: string;
    branch: string;
    service: string;
    date: string;
    message: string;
  }>({
    name: "",
    phone: "",
    branch: SALON.branches[0]!.name,
    service: SERVICES[0]!,
    date: "",
    message: "",
  });

  useEffect(() => {
    const sharedBranch = branches.find((branch) => branch.id === selectedBranchId);
    if (sharedBranch && sharedBranch.name !== selectedBranchName) {
      setSelectedBranchName(sharedBranch.name);
      setForm((current) => ({ ...current, branch: sharedBranch.name }));
      return;
    }
    if (!branches.some((branch) => branch.name === selectedBranchName)) {
      const nextBranch = branches[0]?.name ?? "";
      setSelectedBranchName(nextBranch);
      setForm((current) => ({ ...current, branch: nextBranch }));
      if (branches[0]) saveSelectedBranch(branches[0].id);
    }
  }, [branches, selectedBranchId, selectedBranchName, saveSelectedBranch]);

  useEffect(() => {
    if (services.length > 0 && !services.includes(form.service)) {
      setForm((current) => ({ ...current, service: services[0]! }));
    }
  }, [services, form.service]);

  useEffect(() => {
    let active = true;
    const loadCustomerDetails = async () => {
      const { data } = await supabase.auth.getSession();
      if (!active || !data.session) return;
      const user = data.session.user;
      const metadata = user.user_metadata ?? {};
      const metadataName = [metadata.full_name, metadata.name, metadata.display_name]
        .find((value): value is string => typeof value === "string" && value.trim().length > 0)?.trim() ?? "";
      const metadataPhone = user.phone ?? [metadata.phone, metadata.mobile, metadata.phone_number]
        .find((value): value is string => typeof value === "string" && value.trim().length > 0)?.trim() ?? "";
      setForm((current) => ({
        ...current,
        name: current.name || metadataName,
        phone: current.phone || metadataPhone,
      }));
      try {
        const { data: profile } = await apiRequest<{ data: { name: string; phone: string } }>("/api/customer/profile");
        if (!active) return;
        setForm((current) => ({
          ...current,
          name: current.name || profile.name,
          phone: current.phone || profile.phone,
        }));
      } catch (error) {
        console.warn("Could not load saved customer contact details", error);
      }
    };
    void loadCustomerDetails();
    const { data: listener } = supabase.auth.onAuthStateChange(() => { void loadCustomerDetails(); });
    return () => { active = false; listener.subscription.unsubscribe(); };
  }, []);

  const branchDirections = selectedBranch.mapDirections;
  const branchMap = selectedBranch.mapEmbed;

  function selectBranch(branchName: string) {
    setSelectedBranchName(branchName);
    const branch = branches.find((item) => item.name === branchName);
    if (branch) saveSelectedBranch(branch.id);
    setForm((previous) => ({
      ...previous,
      branch: branchName,
    }));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    const bookingBranch =
      branches.find(
        (branch) => branch.name === form.branch,
      ) ?? branches[0] ?? FALLBACK_PUBLIC_BRANCHES[0]!;

    const text = `Hi ${salonName}!

Name: ${form.name}
Phone: ${form.phone}

Selected Branch: ${bookingBranch.name}
Branch Address: ${bookingBranch.address}
Branch Phone: ${bookingBranch.phone}

Service: ${form.service}
Preferred date: ${form.date}
Message: ${form.message}`;

    window.open(waLink(text, bookingBranch.whatsapp), "_blank", "noopener");
  }

  const field =
    "mt-1 w-full min-h-11 rounded-xl border border-input bg-card px-4 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-ring/30";

  return (
    <section className="mx-auto page-shell py-14">

      {/* PAGE HEADING */}
      <div className="text-center">
        <p className="font-script text-3xl text-primary">
          Say Hello
        </p>

        <h1 className="mt-2 text-4xl">
          Contact &amp; Location
        </h1>

        <p className="mx-auto mt-4 max-w-2xl text-muted-foreground">
          Send us your booking details and we'll confirm on WhatsApp
          — usually within the hour during salon timings.
        </p>
      </div>

      {/* SALON BRANCHES */}
      <section className="mt-12">

        <div className="mb-6 text-center">
          <p className="font-script text-2xl text-primary">
            Find Your Nearest Salon
          </p>

          <h2 className="mt-1 text-3xl">
            Our Branches
          </h2>

          <p className="mt-2 text-sm text-muted-foreground">
            Choose a branch to view its details and location.
          </p>
        </div>

        {/* BRANCH CARDS */}
        <div className="grid gap-4 md:grid-cols-3">
          {branches.map((branch) => {
            const isSelected =
              selectedBranch.name === branch.name;

            return (
              <button
                key={branch.name}
                type="button"
                onClick={() => selectBranch(branch.name)}
                aria-pressed={isSelected}
                className={`group relative rounded-2xl border p-5 text-left transition-all duration-300 hover:-translate-y-1 hover:shadow-lg ${
                  isSelected
                    ? "border-primary bg-accent/40 shadow-soft"
                    : "border-border bg-card hover:border-primary/50"
                }`}
              >
                {isSelected && (
                  <span className="absolute right-4 top-4 inline-flex items-center gap-1 rounded-full bg-primary px-3 py-1 text-xs text-primary-foreground">
                    <CheckCircle2 className="size-3" />
                    Selected
                  </span>
                )}

                <div className="mb-4 flex size-11 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <MapPin className="size-5" aria-hidden />
                </div>

                <h3 className="text-lg font-semibold">
                  {branch.name}
                </h3>

                <p className="mt-2 min-h-12 text-sm leading-6 text-muted-foreground">
                  {branch.address}
                </p>

                <span className="mt-4 inline-flex items-center gap-2 text-sm font-medium hover:text-primary">
                  <Phone className="size-4" aria-hidden />
                  {branch.phone}
                </span>

                <p className="mt-4 text-sm font-semibold text-primary">
                  {isSelected
                    ? "Currently Viewing"
                    : "View Branch Details →"}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* BOOKING FORM AND SELECTED BRANCH DETAILS */}
      <div className="mt-12 grid items-stretch gap-8 md:grid-cols-2">

        {/* LEFT: REQUEST A BOOKING */}
        <form
          onSubmit={handleSubmit}
          className="flex h-full flex-col rounded-2xl border border-border bg-card p-6 md:p-8"
        >
          <h2 className="text-2xl">
            Request a Booking
          </h2>

          <div className="mt-5 flex-1 space-y-4">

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
              Select Branch

              <select
                required
                value={form.branch}
                onChange={(e) => selectBranch(e.target.value)}
                className={field}
              >
                {branches.map((branch) => (
                  <option
                    key={branch.name}
                    value={branch.name}
                  >
                    {branch.name}
                  </option>
                ))}
              </select>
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
                {services.map((service) => (
                  <option key={service} value={service}>
                    {service}
                  </option>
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

        {/* RIGHT: SALON DETAILS AND MAP */}
        <div className="flex h-full flex-col gap-5">

          {/* SELECTED BRANCH SALON DETAILS */}
          <div className="flex-1 rounded-2xl border border-border bg-card p-6">

            <p className="font-script text-2xl text-primary">
              Your Selected Location
            </p>

            <h2 className="mt-2 text-2xl">
              Salon Details
            </h2>

            <h3 className="mt-3 font-semibold text-primary">
              {selectedBranch.name}
            </h3>

            <ul className="mt-4 space-y-4 text-sm text-muted-foreground">

              <li className="flex gap-3">
                <MapPin className="mt-0.5 size-4 shrink-0 text-primary" />

                <span>
                  {selectedBranch.address}
                </span>
              </li>

              <li className="flex gap-3">
                <Phone className="mt-0.5 size-4 shrink-0 text-primary" />

                <a
                  href={selectedBranch.phoneHref}
                  className="hover:text-foreground"
                >
                  {selectedBranch.phone}
                </a>
              </li>

              <li className="flex gap-3">
                <Mail className="mt-0.5 size-4 shrink-0 text-primary" />

                <a href={`mailto:${selectedBranch.email}`}>
                  {selectedBranch.email}
                </a>
              </li>

              <li className="flex gap-3">
                <Clock className="mt-0.5 size-4 shrink-0 text-primary" />
                {selectedBranch.hours}
              </li>

            </ul>

            <div className="mt-5 flex flex-wrap gap-3">

              <a
                href={selectedBranch.phoneHref}
                className="inline-flex min-h-11 items-center gap-2 rounded-full border border-primary px-5 text-sm font-medium hover:bg-accent"
              >
                <Phone className="size-4" />
                Call Branch
              </a>

              <a
                href={branchDirections}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground"
              >
                <Navigation className="size-4" />
                Get Directions
              </a>

            </div>

            {/* SOCIAL LINKS */}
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
          <div className="mb-3">
  <h3 className="font-semibold text-gray-900">
    {salonName} — {selectedBranch.name}
  </h3>
  <p className="text-sm text-gray-500">
    <MapPin className="inline h-4 w-4 mr-1" />
    {selectedBranch.address}
  </p>
</div>

          {/* SELECTED BRANCH GOOGLE MAP */}
          <iframe
            key={selectedBranch.name}
            title={`${selectedBranch.name} Google Maps Location`}
            src={branchMap}
            loading="lazy"
            className="h-64 w-full rounded-2xl border border-border"
            referrerPolicy="no-referrer-when-downgrade"
            allowFullScreen
          />

        </div>
      </div>
    </section>
  );
}
