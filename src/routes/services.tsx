import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Check, Clock } from "lucide-react";
import { WhatsAppButton } from "@/features/site/components/WhatsAppButton";
import { ServiceFeedback } from "@/features/catalog/components/ServiceFeedback";
import { useSalonBranding } from "@/features/salon/model/useSalonBranding";
import { PUBLIC_DATA_REFRESH_MS } from "@/infrastructure/api/client";
import { Reveal } from "@/features/site/components/Reveal";
import { SERVICE_CATEGORIES, type ServiceItem } from "@/features/catalog/model/services";
import {
  FALLBACK_PUBLIC_SERVICES,
  fetchPublicServices,
  groupPublicServices,
  PUBLIC_SERVICES_QUERY_KEY,
} from "@/features/catalog/api/public-services";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/shared/ui/accordion";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";

export const Route = createFileRoute("/services")({
  head: () => ({
    meta: [
      { title: "Services & Prices | Bridal Makeup Rawalpindi – Lush Beauty Salon" },
      {
        name: "description",
        content:
          "Bridal makeup from Rs. 12,000, party makeup, keratin, facials and more at Lush Beauty Salon, Commercial Market Rawalpindi. Full price list with photos.",
      },
      { property: "og:title", content: "Services & Prices – Lush Beauty Salon Rawalpindi" },
      {
        property: "og:description",
        content: "Complete bridal, party, hair and skincare price list for our Commercial Market branch.",
      },
      { property: "og:url", content: "/services" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "/services" }],
  }),
  component: ServicesPage,
});

const addons = [
  ["Outstation (Islamabad, Bahria, DHA)", "+ Rs. 2,000"],
  ["Early Morning (before 9 AM)", "+ Rs. 3,000"],
  ["Extra Hairstyling", "Rs. 5,000"],
];

const faqs = [
  ["Do you offer bridal trials?", "Yes — a full trial session is included in every bridal package so you can finalise your look in advance."],
  ["How far in advance should I book?", "For weddings we recommend 2–3 months ahead. Party bookings are usually available within the same week."],
  ["Do you travel for bookings?", "Yes, we cover Rawalpindi and Islamabad including Bahria Town, DHA and Gulberg. An outstation charge of Rs. 2,000 applies."],
  ["What products do you use?", "Only premium international brands — MAC, Huda Beauty, Charlotte Tilbury, Bobbi Brown and similar."],
  ["How can I pay?", "EasyPaisa, JazzCash, bank transfer or cash at the salon. You can hold a slot with a 50% advance and pay the balance on the day."],
];

function ServicesPage() {
  const { salonName, tenantSlug } = useSalonBranding();
  const [active, setActive] = useState<ServiceItem | null>(null);
  const servicesQuery = useQuery({
    queryKey: [...PUBLIC_SERVICES_QUERY_KEY, tenantSlug],
    queryFn: fetchPublicServices,
    staleTime: 60_000,
    refetchInterval: PUBLIC_DATA_REFRESH_MS,
  });
  const categories = servicesQuery.isError
    ? groupPublicServices(tenantSlug === "lush-beauty-salon" ? FALLBACK_PUBLIC_SERVICES : [])
    : servicesQuery.data
      ? groupPublicServices(servicesQuery.data)
      : tenantSlug === "lush-beauty-salon" ? SERVICE_CATEGORIES : [];

  return (
    <>
      <section className="bg-blush py-14">
        <div className="mx-auto page-shell text-center">
          <p className="font-script text-3xl text-primary">Our Menu</p>
          <h1 className="mt-2 text-4xl">Services &amp; Pricing</h1>
          <p className="mx-auto mt-4 max-w-2xl text-muted-foreground">
            From bridal makeup to party looks, hair treatments to facials, we offer a complete range
            of beauty services. Every listing shows what's included, how long it takes and what it
            costs.
          </p>
        </div>
      </section>

      <section className="mx-auto space-y-14 page-shell py-14">
        {categories.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border py-14 text-center text-sm text-muted-foreground">
            No active services are available right now. Please contact the salon for details.
          </div>
        ) : categories.map((cat) => (
          <div key={cat.title}>
            <Reveal>
              <h2 className="text-2xl">{cat.title}</h2>
              <div className="rule-gold mt-3 w-16" />
              {cat.note && <p className="mt-3 text-sm text-muted-foreground">{cat.note}</p>}
            </Reveal>

            <div className="mt-7 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {cat.items.map((item, i) => (
                <Reveal key={item.id} delay={i * 60}>
                  <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card">
                    <img
                      src={item.image}
                      alt={`${item.name} at ${salonName}`}
                      loading="lazy"
                      width={1200}
                      height={900}
                      className="h-52 w-full object-cover"
                    />
                    <div className="flex flex-1 flex-col p-5">
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="text-lg leading-snug">{item.name}</h3>
                        <span className="shrink-0 rounded-full bg-accent px-3 py-1 text-xs font-medium">
                          {item.price}
                        </span>
                      </div>
                      {item.upcomingPriceAt&&<p className="mt-2 rounded-lg bg-amber-500/10 px-3 py-2 text-xs text-amber-800">Price updates on {new Date(item.upcomingPriceAt).toLocaleString("en-PK",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Karachi"})} — book now at current rate.</p>}
                      <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Clock className="size-3.5" aria-hidden /> {item.duration}
                      </p>
                      <div className="mt-2"><ServiceFeedback serviceId={item.id} compact /></div>
                      <p className="mt-3 text-sm text-muted-foreground">{item.summary}</p>
                      <div className="mt-5 flex flex-wrap gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setActive(item)}
                          className="inline-flex min-h-10 items-center rounded-full border border-border px-4 text-sm"
                        >
                          Details
                        </button>
                        <Link
                          to="/booking"
                          search={{ service: item.id }}
                          className="inline-flex min-h-10 items-center rounded-full bg-primary px-4 text-sm font-medium text-primary-foreground"
                        >
                          Book now
                        </Link>
                      </div>
                    </div>
                  </article>
                </Reveal>
              ))}
            </div>
          </div>
        ))}

        <Reveal>
          <div className="rounded-2xl bg-accent/60 p-6 md:p-8">
            <h2 className="text-2xl">Add-ons</h2>
            <ul className="mt-4 divide-y divide-border">
              {addons.map(([name, price]) => (
                <li key={name} className="flex items-baseline justify-between gap-4 py-3 text-sm">
                  <span>{name}</span>
                  <span className="font-medium">{price}</span>
                </li>
              ))}
            </ul>
          </div>
        </Reveal>

        <Reveal>
          <h2 className="text-2xl">Frequently Asked Questions</h2>
          <Accordion type="single" collapsible className="mt-4">
            {faqs.map(([q, a]) => (
              <AccordionItem key={q} value={q!}>
                <AccordionTrigger className="text-left text-base">{q}</AccordionTrigger>
                <AccordionContent className="text-muted-foreground">{a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </Reveal>
      </section>

      <Dialog open={!!active} onOpenChange={(o) => !o && setActive(null)}>
        <DialogContent className="max-h-[88vh] overflow-y-auto sm:max-w-xl">
          {active && (
            <>
              <img
                src={active.image}
                alt={`${active.name} at ${salonName}`}
                className="h-56 w-full rounded-xl object-cover"
              />
              <DialogHeader className="text-left">
                <DialogTitle className="text-2xl">{active.name}</DialogTitle>
                <DialogDescription>
                  {active.price} · {active.duration}
                </DialogDescription>
              </DialogHeader>
              <p className="text-sm text-muted-foreground">{active.summary}</p>
              <ServiceFeedback serviceId={active.id} />
              <div>
                <h4 className="text-sm font-medium">What's included</h4>
                <ul className="mt-2 space-y-1.5 text-sm text-muted-foreground">
                  {active.includes.map((inc) => (
                    <li key={inc} className="flex gap-2">
                      <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                      {inc}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link
                  to="/booking"
                  search={{ service: active.id }}
                  className="inline-flex min-h-11 items-center rounded-full bg-primary px-6 text-sm font-medium text-primary-foreground"
                >
                  Book &amp; pay online
                </Link>
                <WhatsAppButton
                  label="Ask on WhatsApp"
                  message={`Hi ${salonName}, I'd like to know more about ${active.name} (${active.price}).`}
                />
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
