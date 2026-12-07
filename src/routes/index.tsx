
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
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
import { WhatsAppButton, CallButton } from "@/components/site/WhatsAppButton";
import { Reveal } from "@/components/site/Reveal";
import { TeamSection } from "@/components/site/TeamSection";
import { PanoViewer } from "@/components/site/PanoViewer";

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

function Home() {
  const [lightbox, setLightbox] = useState<number | null>(null);

  // Default selected branch: Commercial Market
  const [selectedBranchName, setSelectedBranchName] = useState(
    SALON.branches[0]!.name,
  );

  const selectedBranch =
    SALON.branches.find(
      (branch) => branch.name === selectedBranchName,
    ) ?? SALON.branches[0]!;

  const branchDirections = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
    selectedBranch.address,
  )}`;

  const branchMap = `https://www.google.com/maps?q=${encodeURIComponent(
    selectedBranch.address,
  )}&output=embed`;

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
            <span>{SALON.branches.length} Branches Available</span>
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
            Open Daily: 10 AM – 7 PM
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

      {/* OUR BRANCHES */}
      <section className="bg-card py-16">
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
                Choose your nearest branch to view its address,
                contact number and location on the map.
              </p>
            </div>
          </Reveal>

          {/* BRANCH SELECTOR CARDS */}
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {SALON.branches.map((branch, index) => {
              const isSelected =
                selectedBranch.name === branch.name;

              return (
                <button
                  key={branch.name}
                  type="button"
                  onClick={() => setSelectedBranchName(branch.name)}
                  aria-pressed={isSelected}
                  className={`relative rounded-2xl border p-6 text-left transition-all hover:-translate-y-1 hover:shadow-lift ${
                    isSelected
                      ? "border-primary bg-accent/60 shadow-soft"
                      : "border-border bg-background hover:border-primary/50"
                  }`}
                >
                  {isSelected && (
                    <span className="absolute right-4 top-4 inline-flex items-center gap-1 rounded-full bg-primary px-3 py-1 text-xs text-primary-foreground">
                      <CheckCircle2 className="size-3" />
                      Selected
                    </span>
                  )}

                  <div className="flex size-11 items-center justify-center rounded-full bg-accent">
                    <MapPin className="size-5 text-primary" />
                  </div>

                  <h3 className="mt-4 text-lg font-semibold">
                    {branch.name}
                  </h3>

                  <p className="mt-2 text-sm text-muted-foreground">
                    {branch.address}
                  </p>

                  <p className="mt-4 flex items-center gap-2 text-sm font-medium">
                    <Phone className="size-4 text-primary" />
                    {branch.phone}
                  </p>

                  <p className="mt-4 text-sm font-medium text-primary">
                    {isSelected ? "Currently viewing" : "View branch details"}
                  </p>
                </button>
              );
            })}
          </div>

          {/* SELECTED BRANCH DETAILS */}
          <div className="mt-10 grid gap-8 rounded-3xl border border-border bg-background p-5 md:grid-cols-2 md:p-8">
            <div>
              <p className="font-script text-2xl text-primary">
                Your Selected Location
              </p>

              <h3 className="mt-2 text-2xl font-semibold">
                {selectedBranch.name}
              </h3>

              <div className="mt-6 space-y-4">
                <div className="flex items-start gap-3">
                  <MapPin className="mt-1 size-5 shrink-0 text-primary" />

                  <div>
                    <p className="text-sm font-medium">Branch Address</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {selectedBranch.address}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <Phone className="size-5 shrink-0 text-primary" />

                  <div>
                    <p className="text-sm font-medium">Contact Number</p>
                    <a
                      href={selectedBranch.phoneHref}
                      className="mt-1 text-sm text-muted-foreground hover:text-primary"
                    >
                      {selectedBranch.phone}
                    </a>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <Clock className="size-5 shrink-0 text-primary" />

                  <div>
                    <p className="text-sm font-medium">Opening Hours</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {SALON.hours}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-7 flex flex-wrap gap-3">
                <a
                  href={branchDirections}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-6 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
                >
                  <Navigation className="size-4" />
                  Get Directions
                </a>

                <a
                  href={selectedBranch.phoneHref}
                  className="inline-flex min-h-11 items-center gap-2 rounded-full border border-primary px-6 text-sm font-medium hover:bg-accent"
                >
                  <Phone className="size-4" />
                  Call Branch
                </a>
              </div>

              <p className="mt-5 text-xs text-muted-foreground">
                Selected branch: {selectedBranch.name}
              </p>
            </div>

            {/* DYNAMIC BRANCH MAP */}
            <div className="overflow-hidden rounded-2xl border border-border">
              <iframe
                key={selectedBranch.name}
                title={`${selectedBranch.name} location on Google Maps`}
                src={branchMap}
                loading="lazy"
                className="h-[320px] w-full md:h-full md:min-h-[360px]"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
              />
            </div>
          </div>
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
