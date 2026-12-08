
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Clock,
  MapPin,
  MessageCircle,
  Phone,
  Sparkles,
  Star,
  Scissors,
  Flower2,
  Crown,
  Navigation,
  X,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Gem,
  ArrowRight,
  CalendarDays,
  Tag,
} from "lucide-react";

import heroBride from "@/assets/hero-bride.jpg";
import salonInterior from "@/assets/salon-interior.jpg";
import partyMakeup from "@/assets/party-makeup.jpg";
import hairStyling from "@/assets/hair-styling.jpg";
import walimaBride from "@/assets/walima-bride.jpg";
import mehndiBride from "@/assets/mehndi-bride.jpg";
import softGlam from "@/assets/soft-glam.jpg";
import salonPano from "@/assets/salon-pano.jpg";

import { SALON, localBusinessSchema } from "@/lib/salon";
import { supabase } from "@/integrations/supabase/client";
import { WhatsAppButton, CallButton } from "@/components/site/WhatsAppButton";
import { Reveal } from "@/components/site/Reveal";
import { TeamSection } from "@/components/site/TeamSection";
import { PanoViewer } from "@/components/site/PanoViewer";

type PublicBranch = {
  id: string;
  name: string;
  address: string;
  phone: string;
  phoneHref: string;
  mapDirections: string;
  mapEmbed: string;
  hours: string;
};

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Lush Beauty Salon | Best Bridal Makeup in Rawalpindi" },
      {
        name: "description",
        content:
          "Bridal & party makeup, hair and skincare at Lush Beauty Salon. Visit our Commercial Market, Bahria Town and PWD branches. Book on WhatsApp.",
      },
      {
        property: "og:title",
        content: "Lush Beauty Salon | Bridal Makeup Rawalpindi",
      },
      {
        property: "og:description",
        content:
          "Rawalpindi's premier bridal & party makeup destination. Visit our three branches.",
      },
      { property: "og:url", content: "/" },
      { property: "og:type", content: "website" },
    ],
    links: [{ rel: "canonical", href: "/" }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify(localBusinessSchema),
      },
    ],
  }),
  component: Home,
});

const services = [
  {
    icon: Crown,
    title: "Bridal Makeup",
    copy: "Signature bridal, walima, mehndi & engagement looks that last all day.",
    from: "From Rs. 12,000",
  },
  {
    icon: Sparkles,
    title: "Party Makeup",
    copy: "Event, reception and photoshoot glam tailored to your outfit.",
    from: "From Rs. 8,000",
  },
  {
    icon: Scissors,
    title: "Hair Styling & Treatments",
    copy: "Bridal styling, keratin, botox, colouring, cuts and blow-dry.",
    from: "From Rs. 1,500",
  },
  {
    icon: Flower2,
    title: "Facials & Skincare",
    copy: "Gold, diamond and classic facials plus targeted acne care.",
    from: "From Rs. 3,500",
  },
];

const gallery = [
  {
    src: heroBride,
    alt: "Red and gold Pakistani bridal makeup by Lush Beauty Salon Rawalpindi",
  },
  {
    src: walimaBride,
    alt: "Soft pastel walima bridal makeup and updo hairstyle in Rawalpindi",
  },
  {
    src: mehndiBride,
    alt: "Green and gold mehndi bridal makeup with floral jewellery",
  },
  {
    src: partyMakeup,
    alt: "Evening party makeup with smokey eyes at Lush Beauty Salon",
  },
  {
    src: softGlam,
    alt: "Soft glam bridal makeup close-up by Hira Azhar",
  },
  {
    src: hairStyling,
    alt: "Bridal hair styling with soft curls at Lush Beauty Salon",
  },
];

const testimonials = [
  {
    quote:
      "Best bridal makeup in Rawalpindi! Hira made me look like a dream on my wedding day. Highly recommend.",
    name: "Fatima K.",
    area: "Bahria Town",
  },
  {
    quote:
      "Amazing service and very professional. The salon is clean and hygienic. Will definitely come back!",
    name: "Ayesha R.",
    area: "Satellite Town",
  },
  {
    quote:
      "Booked my walima look on WhatsApp within minutes. The trial session made all the difference.",
    name: "Mahnoor S.",
    area: "Islamabad",
  },
];

const trust = [
  "15+ Years Experience",
  "Certified Professional Stylists",
  "Premium International Products",
  "500+ Happy Brides",
  "Strict Hygiene & Safety Protocols",
];

const formatPrice = (price: number) =>
  `Rs. ${Number(price).toLocaleString("en-PK")}`;

function Home() {
  const [lightbox, setLightbox] = useState<number | null>(null);

  const [selectedBranchName, setSelectedBranchName] = useState(
    SALON.branches[0]!.name,
  );

  // Active branches
  const { data: databaseBranches = [] } = useQuery({
    queryKey: ["public-home-branches"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("branches")
        .select("*")
        .eq("is_active", true)
        .order("sort_order", { ascending: true });

      if (error) throw error;
      return data;
    },
  });

  // Active bridal packages
  const {
    data: bridalPackages = [],
    isLoading: packagesLoading,
    isError: packagesError,
  } = useQuery({
    queryKey: ["public-home-bridal-packages"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("bridal_packages")
        .select("*")
        .eq("is_active", true)
        .order("sort_order", { ascending: true });

      if (error) throw error;
      return data;
    },
  });

  // Convert branches
  const branches: PublicBranch[] =
    databaseBranches.length > 0
      ? databaseBranches.map((branch) => ({
          id: branch.id,
          name: branch.name,
          address: branch.address,
          phone: branch.phone,
          phoneHref:
            branch.phone_href ||
            `tel:${branch.phone.replace(/\s/g, "")}`,
          mapDirections:
            branch.map_directions ||
            `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
              branch.address,
            )}`,
          mapEmbed:
            branch.map_embed ||
            `https://www.google.com/maps?q=${encodeURIComponent(
              branch.address,
            )}&output=embed`,
          hours: branch.hours || SALON.hours,
        }))
      : SALON.branches.map((branch, index) => ({
          id: `fallback-${index}`,
          name: branch.name,
          address: branch.address,
          phone: branch.phone,
          phoneHref: branch.phoneHref,
          mapDirections: branch.mapDirections,
          mapEmbed: `https://www.google.com/maps?q=${encodeURIComponent(
            branch.address,
          )}&output=embed`,
          hours: SALON.hours,
        }));

  const selectedBranch =
    branches.find((branch) => branch.name === selectedBranchName) ??
    branches[0]!;

  const selectedBranchIndex = Math.max(
    0,
    branches.findIndex((branch) => branch.id === selectedBranch.id),
  );

  const changeBranch = (direction: number) => {
    if (branches.length <= 1) return;

    const nextIndex =
      (selectedBranchIndex + direction + branches.length) %
      branches.length;

    setSelectedBranchName(branches[nextIndex]!.name);
  };

  // Check whether package discount is currently valid
  const isDiscountValid = (pkg: (typeof bridalPackages)[number]) => {
    if (pkg.discounted_price === null) return false;

    const today = new Date().toISOString().slice(0, 10);

    if (pkg.offer_start_date && pkg.offer_start_date > today) {
      return false;
    }

    if (pkg.offer_expiry_date && pkg.offer_expiry_date < today) {
      return false;
    }

    return Number(pkg.discounted_price) < Number(pkg.price);
  };

  return (
    <>
      {/* HERO SECTION */}
      <section className="relative overflow-hidden bg-blush">
        <div className="mx-auto grid items-center gap-10 page-shell py-14 md:grid-cols-2 md:py-20">
          <div className="animate-rise">
            <p className="font-script text-3xl text-primary">
              Bridal artistry since 2010
            </p>

            <h1 className="mt-3 text-4xl leading-tight md:text-5xl">
              Rawalpindi's Premier{" "}
              <span className="text-gradient-gold">
                Bridal &amp; Party Makeup
              </span>{" "}
              Destination
            </h1>

            <p className="mt-4 max-w-lg text-muted-foreground">
              Visit us at Commercial Market, Bahria Town and PWD.
              Lush Beauty Salon by Hira Azhar — where every woman
              leaves feeling confident and beautiful.
            </p>

            <div className="mt-7 flex flex-wrap gap-3">
              <WhatsAppButton message="Hi Lush Beauty Salon, I'd like to book an appointment." />

              <Link
                to="/services"
                className="inline-flex min-h-11 items-center justify-center rounded-full border border-primary px-6 py-3 text-sm font-medium text-secondary-foreground transition-colors hover:bg-accent"
              >
                View Our Services
              </Link>
            </div>
          </div>

          <div className="relative">
            <img
              src={heroBride}
              alt="Pakistani bride with signature bridal makeup by Lush Beauty Salon Rawalpindi"
              width={1408}
              height={1600}
              className="w-full rounded-3xl object-cover shadow-lift"
            />
          </div>
        </div>
      </section>

      {/* QUICK INFORMATION */}
      <section className="border-y border-border bg-card">
        <div className="mx-auto grid gap-4 page-shell py-6 text-sm md:grid-cols-4">
          <div className="flex items-center gap-2">
            <MapPin className="size-4 shrink-0 text-primary" />
            <span>{branches.length} Branches Available</span>
          </div>

          <a
            href={selectedBranch.phoneHref}
            className="flex items-center gap-2"
          >
            <Phone className="size-4 shrink-0 text-primary" />
            {selectedBranch.phone}
          </a>

          <div className="flex items-center gap-2">
            <Clock className="size-4 shrink-0 text-primary" />
            {selectedBranch.hours}
          </div>

          <div className="flex items-center gap-2">
            <MessageCircle className="size-4 shrink-0 text-primary" />
            WhatsApp Booking Available
          </div>
        </div>
      </section>

      {/* SERVICES */}
      <section className="mx-auto page-shell py-16">
        <Reveal>
          <h2 className="text-center text-3xl">Our Services</h2>

          <p className="mx-auto mt-3 max-w-2xl text-center text-muted-foreground">
            From bridal makeup to party looks, hair treatments to facials
            — a complete range of beauty services with premium products
            and personalised attention.
          </p>
        </Reveal>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {services.map((s, i) => (
            <Reveal key={s.title} delay={i * 80}>
              <Link
                to="/services"
                className="block h-full rounded-2xl border border-border bg-card p-6 transition-shadow hover:shadow-lift"
              >
                <s.icon className="size-6 text-primary" aria-hidden />

                <h3 className="mt-4 text-xl">{s.title}</h3>

                <p className="mt-2 text-sm text-muted-foreground">
                  {s.copy}
                </p>

                <p className="mt-4 text-sm font-medium text-secondary-foreground">
                  {s.from}
                </p>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {/* BRIDAL PACKAGES */}
      {(packagesLoading || packagesError || bridalPackages.length > 0) && (
        <section className="relative overflow-hidden bg-accent/40 py-16">
          <div className="mx-auto page-shell">
            <Reveal>
              <div className="text-center">
                <p className="font-script text-3xl text-primary">
                  Your Dream Wedding Look
                </p>

                <h2 className="mt-2 text-3xl md:text-4xl">
                  Our Bridal Packages
                </h2>

                <p className="mx-auto mt-3 max-w-2xl text-muted-foreground">
                  Discover our specially designed bridal packages.
                  From mehndi to walima, let our experts make your
                  special moments unforgettable.
                </p>
              </div>
            </Reveal>

            {packagesLoading && (
              <div className="mt-10 text-center text-sm text-muted-foreground">
                Loading bridal packages...
              </div>
            )}

            {packagesError && (
              <div className="mt-10 rounded-xl border border-border bg-card p-6 text-center text-sm text-muted-foreground">
                Bridal packages are temporarily unavailable.
              </div>
            )}

            {!packagesLoading && !packagesError && (
              <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {bridalPackages.map((pkg, index) => {
                  const hasDiscount = isDiscountValid(pkg);

                  return (
                    <Reveal key={pkg.id} delay={index * 90}>
                      <article className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-soft transition-all duration-500 hover:-translate-y-2 hover:shadow-lift">
                        {/* PACKAGE IMAGE */}
                        <div className="relative h-64 overflow-hidden bg-blush">
                          <img
                            src={pkg.image_url || heroBride}
                            alt={pkg.title}
                            loading="lazy"
                            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
                          />

                          <div className="absolute inset-0 bg-gradient-to-t from-foreground/50 to-transparent" />

                          {pkg.is_featured && (
                            <div className="absolute left-4 top-4 inline-flex items-center gap-1 rounded-full bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground shadow-md">
                              <Star className="size-3 fill-current" />
                              Featured
                            </div>
                          )}

                          {hasDiscount && (
                            <div className="absolute right-4 top-4 rounded-full bg-destructive px-3 py-1.5 text-xs font-semibold text-white shadow-md">
                              Special Offer
                            </div>
                          )}

                          <div className="absolute bottom-4 left-5 right-5">
                            <p className="text-xs font-medium uppercase tracking-[0.2em] text-white/80">
                              {pkg.category.replaceAll("_", " ")}
                            </p>

                            <h3 className="mt-1 text-2xl font-semibold text-white">
                              {pkg.title}
                            </h3>
                          </div>
                        </div>

                        {/* PACKAGE DETAILS */}
                        <div className="flex flex-1 flex-col p-6">
                          <p className="text-sm leading-6 text-muted-foreground">
                            {pkg.description || "A beautiful experience crafted especially for your special day."}
                          </p>

                          {/* PRICE */}
                          <div className="mt-5 flex flex-wrap items-center gap-3">
                            {hasDiscount ? (
                              <>
                                <span className="text-2xl font-bold text-primary">
                                  {formatPrice(Number(pkg.discounted_price))}
                                </span>

                                <span className="text-sm text-muted-foreground line-through">
                                  {formatPrice(Number(pkg.price))}
                                </span>
                              </>
                            ) : (
                              <span className="text-2xl font-bold text-primary">
                                {formatPrice(Number(pkg.price))}
                              </span>
                            )}
                          </div>

                          {/* OFFER EXPIRY */}
                          {hasDiscount && pkg.offer_expiry_date && (
                            <p className="mt-2 flex items-center gap-2 text-xs text-destructive">
                              <CalendarDays className="size-3.5" />
                              Offer ends: {new Date(
                                `${pkg.offer_expiry_date}T00:00:00`,
                              ).toLocaleDateString("en-PK", {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                              })}
                            </p>
                          )}

                          {/* DURATION */}
                          {pkg.duration && (
                            <div className="mt-5 flex items-center gap-2 text-sm text-muted-foreground">
                              <Clock className="size-4 text-primary" />
                              {pkg.duration}
                            </div>
                          )}

                          {/* INCLUDED SERVICES */}
                          {pkg.included_services?.length > 0 && (
                            <div className="mt-5 border-t border-border pt-4">
                              <p className="mb-3 text-sm font-semibold">
                                Package Includes
                              </p>

                              <ul className="space-y-2">
                                {pkg.included_services.map((service, i) => (
                                  <li
                                    key={`${pkg.id}-${i}`}
                                    className="flex items-start gap-2 text-sm text-muted-foreground"
                                  >
                                    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" />
                                    {service}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}

                          {/* BOOK BUTTON */}
                          <div className="mt-auto pt-6">
                            <WhatsAppButton
                              block
                              message={`Hi Lush Beauty Salon, I am interested in the ${pkg.title} bridal package priced at ${formatPrice(
                                hasDiscount
                                  ? Number(pkg.discounted_price)
                                  : Number(pkg.price),
                              )}. Please share more details.`}
                            />
                          </div>
                        </div>
                      </article>
                    </Reveal>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      )}

      {/* WHY CHOOSE US */}
      <section className="bg-accent/60 py-16">
        <div className="mx-auto page-shell">
          <Reveal>
            <h2 className="text-center text-3xl">
              Why Brides Choose Lush
            </h2>
          </Reveal>

          <ul className="mx-auto mt-8 grid max-w-4xl gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {trust.map((t, i) => (
              <Reveal key={t} delay={i * 60}>
                <li className="flex items-center gap-3 rounded-xl bg-card px-4 py-4 text-sm shadow-soft">
                  <Sparkles
                    className="size-4 shrink-0 text-primary"
                    aria-hidden
                  />
                  {t}
                </li>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      {/* GALLERY */}
      <section className="mx-auto page-shell py-16">
        <Reveal>
          <h2 className="text-center text-3xl">Featured Work</h2>

          <p className="mt-3 text-center text-muted-foreground">
            A glimpse of recent brides and party looks.
          </p>
        </Reveal>

        <div className="mt-10 grid grid-cols-2 gap-3 md:grid-cols-3">
          {gallery.map((img, i) => (
            <button
              key={img.alt}
              type="button"
              onClick={() => setLightbox(i)}
              className="group overflow-hidden rounded-2xl"
              aria-label={`View larger: ${img.alt}`}
            >
              <img
                src={img.src}
                alt={img.alt}
                loading="lazy"
                width={900}
                height={1100}
                className="h-64 w-full object-cover transition-transform duration-500 group-hover:scale-105 md:h-80"
              />
            </button>
          ))}
        </div>

        <div className="mt-8 text-center">
          <Link
            to="/portfolio"
            className="inline-flex min-h-11 items-center rounded-full border border-primary px-6 text-sm font-medium"
          >
            View Full Portfolio
          </Link>
        </div>
      </section>

      {/* IMAGE LIGHTBOX */}
      {lightbox !== null && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-foreground/80 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setLightbox(null)}
        >
          <button
            type="button"
            aria-label="Close image"
            onClick={() => setLightbox(null)}
            className="absolute top-5 right-5 inline-flex size-11 items-center justify-center rounded-full bg-card"
          >
            <X className="size-5" />
          </button>

          <img
            src={gallery[lightbox]!.src}
            alt={gallery[lightbox]!.alt}
            className="max-h-[85vh] w-auto rounded-2xl object-contain"
          />
        </div>
      )}

      {/* TESTIMONIALS */}
      <section className="bg-blush py-16">
        <div className="mx-auto page-shell">
          <Reveal>
            <h2 className="text-center text-3xl">
              What Our Clients Say
            </h2>
          </Reveal>

          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {testimonials.map((t, i) => (
              <Reveal key={t.name} delay={i * 80}>
                <figure className="h-full rounded-2xl bg-card p-6 shadow-soft">
                  <div
                    className="flex gap-1 text-gold"
                    aria-label="5 out of 5 stars"
                  >
                    {Array.from({ length: 5 }).map((_, s) => (
                      <Star
                        key={s}
                        className="size-4 fill-current"
                        aria-hidden
                      />
                    ))}
                  </div>

                  <blockquote className="mt-4 text-sm text-muted-foreground">
                    "{t.quote}"
                  </blockquote>

                  <figcaption className="mt-4 text-sm font-medium">
                    {t.name} — {t.area}
                  </figcaption>
                </figure>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* OUR BRANCHES - ANIMATED SLIDER */}
      <section className="relative overflow-hidden bg-card py-16">
        <div className="mx-auto page-shell">
          <Reveal>
            <div className="text-center">
              <p className="font-script text-3xl text-primary">
                Visit Lush Beauty Salon
              </p>

              <h2 className="mt-2 text-3xl">
                Our Branches
              </h2>

              <p className="mx-auto mt-3 max-w-2xl text-muted-foreground">
                Explore our branches and find the perfect location
                for your next beauty experience.
              </p>
            </div>
          </Reveal>

          {branches.length > 0 && (
            <>
              <div className="relative mx-auto mt-10 max-w-5xl">
                <div
                  key={selectedBranch.id}
                  className="grid animate-rise gap-5 rounded-3xl border border-border bg-background p-5 shadow-soft md:grid-cols-2 md:gap-8 md:p-8"
                >
                  {/* BRANCH INFORMATION */}
                  <div className="flex flex-col justify-center">
                    <div className="flex items-center gap-2 text-primary">
                      <MapPin className="size-5" />

                      <span className="text-sm font-medium">
                        Branch {selectedBranchIndex + 1} of {branches.length}
                      </span>
                    </div>

                    <h3 className="mt-4 text-2xl font-semibold md:text-3xl">
                      {selectedBranch.name}
                    </h3>

                    <p className="mt-3 text-sm leading-6 text-muted-foreground">
                      Find us at your nearest Lush Beauty Salon
                      location. Our team is ready to welcome you.
                    </p>

                    <div className="mt-7 space-y-5">
                      <div className="flex items-start gap-3">
                        <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent">
                          <MapPin className="size-5 text-primary" />
                        </div>

                        <div>
                          <p className="text-sm font-medium">
                            Branch Address
                          </p>

                          <p className="mt-1 text-sm text-muted-foreground">
                            {selectedBranch.address}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent">
                          <Phone className="size-5 text-primary" />
                        </div>

                        <div>
                          <p className="text-sm font-medium">
                            Contact Number
                          </p>

                          <a
                            href={selectedBranch.phoneHref}
                            className="mt-1 text-sm text-muted-foreground hover:text-primary"
                          >
                            {selectedBranch.phone}
                          </a>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent">
                          <Clock className="size-5 text-primary" />
                        </div>

                        <div>
                          <p className="text-sm font-medium">
                            Opening Hours
                          </p>

                          <p className="mt-1 text-sm text-muted-foreground">
                            {selectedBranch.hours}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="mt-8 flex flex-wrap gap-3">
                      <a
                        href={selectedBranch.mapDirections}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground transition-all hover:-translate-y-0.5 hover:opacity-90"
                      >
                        <Navigation className="size-4" />
                        Get Directions
                      </a>

                      <a
                        href={selectedBranch.phoneHref}
                        className="inline-flex min-h-11 items-center gap-2 rounded-full border border-primary px-5 text-sm font-medium transition-colors hover:bg-accent"
                      >
                        <Phone className="size-4" />
                        Call Branch
                      </a>
                    </div>
                  </div>

                  {/* BRANCH MAP */}
                  <div className="relative min-h-[320px] overflow-hidden rounded-2xl border border-border bg-accent/30 md:min-h-[430px]">
                    <iframe
                      key={selectedBranch.id}
                      title={`${selectedBranch.name} location on Google Maps`}
                      src={selectedBranch.mapEmbed}
                      loading="lazy"
                      className="absolute inset-0 h-full w-full"
                      referrerPolicy="no-referrer-when-downgrade"
                      allowFullScreen
                    />

                    <div className="absolute bottom-3 left-3 rounded-full border border-border bg-card/95 px-4 py-2 text-xs font-medium shadow-soft">
                      <MapPin className="mr-1 inline size-3 text-primary" />
                      {selectedBranch.name}
                    </div>
                  </div>
                </div>

                {/* PREVIOUS AND NEXT BUTTONS */}
                {branches.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => changeBranch(-1)}
                      aria-label="Previous branch"
                      className="absolute -left-3 top-1/2 z-10 flex size-11 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-card shadow-lift transition-all hover:scale-110 hover:bg-accent md:-left-6 md:size-12"
                    >
                      <ChevronLeft className="size-6 text-primary" />
                    </button>

                    <button
                      type="button"
                      onClick={() => changeBranch(1)}
                      aria-label="Next branch"
                      className="absolute -right-3 top-1/2 z-10 flex size-11 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-card shadow-lift transition-all hover:scale-110 hover:bg-accent md:-right-6 md:size-12"
                    >
                      <ChevronRight className="size-6 text-primary" />
                    </button>
                  </>
                )}
              </div>

              {/* SLIDER DOTS */}
              <div className="mt-8 flex items-center justify-center gap-3">
                {branches.map((branch, index) => (
                  <button
                    key={branch.id}
                    type="button"
                    onClick={() => setSelectedBranchName(branch.name)}
                    aria-label={`Show ${branch.name}`}
                    aria-current={
                      selectedBranchIndex === index ? "true" : undefined
                    }
                    className={`h-2.5 rounded-full transition-all duration-300 ${
                      selectedBranchIndex === index
                        ? "w-9 bg-primary"
                        : "w-2.5 bg-primary/25 hover:bg-primary/60"
                    }`}
                  />
                ))}
              </div>

              {/* BRANCH NAME BUTTONS */}
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                {branches.map((branch) => (
                  <button
                    key={branch.id}
                    type="button"
                    onClick={() => setSelectedBranchName(branch.name)}
                    className={`rounded-full border px-4 py-2 text-xs transition-all ${
                      selectedBranch.name === branch.name
                        ? "border-primary bg-accent text-primary"
                        : "border-border text-muted-foreground hover:border-primary hover:text-primary"
                    }`}
                  >
                    {branch.name}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </section>

      {/* TEAM */}
      <TeamSection />

      {/* 360 TOUR */}
      <section className="bg-accent/50 py-16">
        <div className="mx-auto page-shell">
          <Reveal>
            <div className="text-center">
              <p className="font-script text-3xl text-primary">
                Virtual Visit
              </p>

              <h2 className="mt-2 text-3xl">
                Take a 360° Tour of the Salon
              </h2>

              <p className="mx-auto mt-3 max-w-xl text-muted-foreground">
                Explore our Commercial Market branch and take a
                virtual look inside Lush Beauty Salon.
              </p>
            </div>

            <div className="mt-8">
              <PanoViewer
                src={salonPano}
                alt="360 degree panorama of Lush Beauty Salon styling floor in Rawalpindi"
                className="h-[280px] md:h-[420px]"
              />
            </div>

            <div className="mt-6 text-center">
              <Link
                to="/tour"
                className="inline-flex min-h-12 items-center rounded-full border border-primary px-6 text-sm font-medium"
              >
                Explore full tour
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="relative overflow-hidden">
        <img
          src={salonInterior}
          alt="Interior of Lush Beauty Salon"
          loading="lazy"
          width={1408}
          height={1008}
          className="h-80 w-full object-cover"
        />

        <div className="absolute inset-0 flex flex-col items-center justify-center bg-foreground/55 px-4 text-center">
          <h2 className="text-3xl text-background">
            Ready to Look Your Best?
          </h2>

          <p className="mt-2 text-sm text-background/85">
            Walk-ins welcome · Bridal bookings 2–3 months in advance
          </p>

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <WhatsAppButton />
            <CallButton className="bg-card" />
          </div>
        </div>
      </section>
    </>
  );
}
