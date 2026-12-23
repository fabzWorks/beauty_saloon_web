import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock,
  MessageCircle,
  Sparkles,
  Star,
} from "lucide-react";
import heroBride from "@/assets/hero-bride.jpg";
import {
  apiRequest,
  getActiveTenantSlug,
  PUBLIC_DATA_REFRESH_MS,
} from "@/infrastructure/api/client";
import { useSalonBranding } from "@/features/salon/model/useSalonBranding";
import { SALON } from "@/features/salon/model/config";
import { Reveal } from "@/features/site/components/Reveal";

export const Route = createFileRoute("/bridal-packages")({
  head: () => ({
    meta: [
      { title: "Bridal Packages | Lush Beauty Salon" },
      {
        name: "description",
        content: "Explore bridal makeup and wedding packages, inclusions and current prices.",
      },
      { property: "og:title", content: "Bridal Packages | Lush Beauty Salon" },
      {
        property: "og:description",
        content:
          "Find the bridal package for your wedding events and book your salon consultation.",
      },
    ],
  }),
  component: BridalPackagesPage,
});

type BridalPackage = {
  id: string;
  title: string;
  category: string;
  description: string;
  image_url: string;
  price: number;
  discounted_price: number | null;
  offer_start_date: string | null;
  offer_expiry_date: string | null;
  included_services: string[];
  duration: string;
  is_featured: boolean;
};

function BridalPackagesPage() {
  const { salonName } = useSalonBranding();
  const tenantSlug = getActiveTenantSlug();
  const packagesQuery = useQuery({
    queryKey: ["public-all-bridal-packages", tenantSlug],
    queryFn: async () => {
      const { data } = await apiRequest<{ data: BridalPackage[] }>("/api/public/bridal-packages");
      return data;
    },
    refetchInterval: PUBLIC_DATA_REFRESH_MS,
  });
  const packages = packagesQuery.data ?? [];
  const price = (amount: number) => `Rs. ${Number(amount).toLocaleString("en-PK")}`;
  const hasActiveDiscount = (item: BridalPackage) => {
    if (item.discounted_price === null || Number(item.discounted_price) >= Number(item.price))
      return false;
    const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Karachi" });
    return (
      (!item.offer_start_date || item.offer_start_date <= today) &&
      (!item.offer_expiry_date || item.offer_expiry_date >= today)
    );
  };
  const whatsapp = (item: BridalPackage, amount: number) =>
    `Hi ${salonName}, I am interested in the ${item.title} package priced at ${price(amount)}. Please share details and booking availability.`;

  return (
    <main>
      <section className="bg-accent/40 py-14 md:py-20">
        <div className="mx-auto page-shell">
          <Reveal>
            <div className="mx-auto max-w-3xl text-center">
              <p className="font-script text-3xl text-primary">Your dream wedding look</p>
              <h1 className="mt-2 text-4xl md:text-5xl">Bridal Packages</h1>
              <p className="mt-4 leading-7 text-muted-foreground">
                Explore every bridal experience offered by {salonName}, with package details,
                included services and current pricing.
              </p>
            </div>
          </Reveal>

          {packagesQuery.isLoading && (
            <div className="py-16 text-center text-muted-foreground">Loading bridal packages…</div>
          )}
          {packagesQuery.isError && (
            <div
              role="alert"
              className="mx-auto mt-10 max-w-xl rounded-2xl border border-destructive/30 bg-card p-6 text-center text-sm text-destructive"
            >
              Bridal packages could not be loaded right now. Please try again shortly.
            </div>
          )}
          {!packagesQuery.isLoading && !packagesQuery.isError && packages.length === 0 && (
            <div className="mx-auto mt-10 max-w-xl rounded-2xl border border-border bg-card p-8 text-center">
              <Sparkles className="mx-auto size-8 text-primary" />
              <h2 className="mt-3 text-xl font-semibold">Packages are being prepared</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Please contact the salon to discuss your wedding plans.
              </p>
            </div>
          )}

          {packages.length > 0 && (
            <div className="mt-10 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {packages.map((item, index) => {
                const discounted = hasActiveDiscount(item);
                const amount = discounted ? Number(item.discounted_price) : Number(item.price);
                return (
                  <Reveal key={item.id} delay={index * 50}>
                    <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition hover:-translate-y-1 hover:shadow-lift">
                      <div className="relative h-56 overflow-hidden bg-accent">
                        <img
                          src={item.image_url || heroBride}
                          alt={item.title}
                          className="size-full object-cover"
                          loading={index < 3 ? "eager" : "lazy"}
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-foreground/55 to-transparent" />
                        {item.is_featured && (
                          <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground">
                            <Star className="size-3 fill-current" /> Featured
                          </span>
                        )}
                        {discounted && (
                          <span className="absolute right-3 top-3 rounded-full bg-destructive px-3 py-1 text-xs font-semibold text-white">
                            Special offer
                          </span>
                        )}
                        <span className="absolute bottom-3 left-3 rounded-full bg-card/90 px-3 py-1 text-xs font-medium capitalize">
                          {item.category.replaceAll("_", " ")}
                        </span>
                      </div>
                      <div className="flex flex-1 flex-col p-5">
                        <h2 className="text-xl font-semibold">{item.title}</h2>
                        <p className="mt-2 min-h-12 text-sm leading-6 text-muted-foreground">
                          {item.description || "A bridal experience crafted for your special day."}
                        </p>
                        <div className="mt-4 flex items-baseline gap-2">
                          <span className="text-2xl font-bold text-primary">{price(amount)}</span>
                          {discounted && (
                            <span className="text-sm text-muted-foreground line-through">
                              {price(item.price)}
                            </span>
                          )}
                        </div>
                        {discounted && item.offer_expiry_date && (
                          <p className="mt-1 flex items-center gap-1 text-xs text-destructive">
                            <CalendarDays className="size-3.5" /> Offer ends{" "}
                            {new Date(`${item.offer_expiry_date}T12:00:00`).toLocaleDateString(
                              "en-PK",
                              { day: "numeric", month: "short", year: "numeric" },
                            )}
                          </p>
                        )}
                        {item.duration && (
                          <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
                            <Clock className="size-4 text-primary" />
                            {item.duration}
                          </p>
                        )}
                        {!!item.included_services?.length && (
                          <div className="mt-4 border-t border-border pt-4">
                            <p className="mb-2 text-sm font-semibold">Package includes</p>
                            <ul className="space-y-2">
                              {item.included_services.map((service, serviceIndex) => (
                                <li
                                  key={`${item.id}-${serviceIndex}`}
                                  className="flex items-start gap-2 text-sm text-muted-foreground"
                                >
                                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" />
                                  {service}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                        <div className="mt-auto flex gap-2 border-t border-border pt-4">
                          <Link
                            to="/booking"
                            className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground hover:opacity-90"
                          >
                            <CalendarDays className="size-4" />
                            Book now
                          </Link>
                          <a
                            href={`https://wa.me/${SALON.whatsapp}?text=${encodeURIComponent(whatsapp(item, amount))}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full border border-primary px-4 text-sm font-semibold text-primary hover:bg-accent"
                          >
                            <MessageCircle className="size-4" />
                            Ask us
                          </a>
                        </div>
                      </div>
                    </article>
                  </Reveal>
                );
              })}
            </div>
          )}
          <div className="mt-10 text-center">
            <Link
              to="/"
              className="inline-flex items-center gap-2 text-sm font-semibold text-primary"
            >
              Back to home <ArrowRight className="size-4" />
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
