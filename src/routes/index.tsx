import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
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
  ArrowRight,
  CalendarDays,
  Heart,
  ShieldCheck,
  Award,
  Camera,
  Instagram,
} from "lucide-react";

import heroBride from "@/assets/hero-bride.jpg";
import salonInterior from "@/assets/salon-interior.jpg";
import partyMakeup from "@/assets/party-makeup.jpg";
import hairStyling from "@/assets/hair-styling.jpg";
import walimaBride from "@/assets/walima-bride.jpg";
import mehndiBride from "@/assets/mehndi-bride.jpg";
import softGlam from "@/assets/soft-glam.jpg";

import { SALON, localBusinessSchema } from "@/features/salon/model/config";
import { apiRequest } from "@/infrastructure/api/client";
import {
  FALLBACK_PUBLIC_BRANCHES,
  fetchPublicBranches,
  PUBLIC_BRANCHES_QUERY_KEY,
} from "@/features/salon/api/public-branches";
import {
  FALLBACK_PUBLIC_SERVICES,
  fetchPublicServices,
  PUBLIC_SERVICES_QUERY_KEY,
} from "@/features/catalog/api/public-services";
import { WhatsAppButton, CallButton } from "@/features/site/components/WhatsAppButton";
import { Reveal } from "@/features/site/components/Reveal";
import { TeamSection } from "@/features/site/components/TeamSection";
import { InteractiveSalon3D } from "@/features/site/components/InteractiveSalon3D";
import {
  FALLBACK_PUBLIC_TOUR,
  fetchPublicTour,
  PUBLIC_TOUR_QUERY_KEY,
} from "@/features/site/api/public-tour";
import { SalonLoader } from "@/shared/components/SalonLoader";
import { useSelectedBranch } from "@/features/salon/model/SelectedBranchProvider";
import { useSalonBranding } from "@/features/salon/model/useSalonBranding";
import { PUBLIC_DATA_REFRESH_MS } from "@/infrastructure/api/client";

const fallbackServices = [
  {
    icon: Crown,
    title: "Bridal Makeup",
    copy: "Signature bridal, walima, mehndi and engagement looks designed around your special day.",
    from: "From Rs. 12,000",
  },
  {
    icon: Sparkles,
    title: "Party Makeup",
    copy: "Elegant event, reception and photoshoot glam tailored to your outfit.",
    from: "From Rs. 8,000",
  },
  {
    icon: Scissors,
    title: "Hair Styling & Treatments",
    copy: "Professional styling, keratin, hair treatments, colouring and blow-dry.",
    from: "From Rs. 1,500",
  },
  {
    icon: Flower2,
    title: "Facials & Skincare",
    copy: "Relaxing facials and skincare treatments for a fresh, radiant look.",
    from: "From Rs. 3,500",
  },
];

const gallery = [
  {
    src: heroBride,
    alt: "Red and gold Pakistani bridal makeup look",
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
    alt: "Evening party makeup with smokey eyes",
  },
  {
    src: softGlam,
    alt: "Soft glam bridal makeup close-up by Hira Azhar",
  },
  {
    src: hairStyling,
    alt: "Bridal hair styling with soft curls",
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
  {
    icon: Award,
    title: "15+ Years",
    copy: "Beauty industry experience",
  },
  {
    icon: Heart,
    title: "500+ Brides",
    copy: "Beautiful memories created",
  },
  {
    icon: ShieldCheck,
    title: "Hygiene First",
    copy: "Careful beauty practices",
  },
  {
    icon: Sparkles,
    title: "Premium Products",
    copy: "Quality beauty essentials",
  },
];

const formatPrice = (price: number) => `Rs. ${Number(price).toLocaleString("en-PK")}`;

function Home() {
  const { selectedBranchId, selectBranch } = useSelectedBranch();
  const { salonName, tenantSlug } = useSalonBranding();
  const [lightbox, setLightbox] = useState<number | null>(null);
  const [activeTourRoom, setActiveTourRoom] = useState<"floor" | "bridal">("floor");
  const [selectedBranchName, setSelectedBranchName] = useState<string>(
    SALON.branches[0]?.name ?? "",
  );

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

  const tourQuery = useQuery({
    queryKey: [...PUBLIC_TOUR_QUERY_KEY, tenantSlug],
    queryFn: fetchPublicTour,
    staleTime: 5 * 60_000,
    refetchInterval: PUBLIC_DATA_REFRESH_MS,
  });
  const tourScenes = tourQuery.data?.length ? tourQuery.data : FALLBACK_PUBLIC_TOUR;
  const activeTourScene = tourScenes.find((scene) => scene.id === activeTourRoom) ?? tourScenes[0]!;

  // Active bridal packages managed from admin panel
  const {
    data: bridalPackages = [],
    isLoading: packagesLoading,
    isError: packagesError,
  } = useQuery({
    queryKey: ["public-home-bridal-packages", tenantSlug],
    queryFn: async () => {
      const { data } = await apiRequest<{
        data: {
          id: string;
          title: string;
          category: string;
          description: string;
          image_url: string;
          price: number;
          discounted_price: number | null;
          included_services: string[];
          duration: string;
          is_featured: boolean;
        }[];
      }>("/api/public/bridal-packages");
      return data;
    },
    refetchInterval: PUBLIC_DATA_REFRESH_MS,
  });
  const { data: upcomingPriceRevisions = [] } = useQuery({
    queryKey: ["public-price-revisions", tenantSlug],
    queryFn: async () => {
      const { data } = await apiRequest<{
        data: {
          target_type: string;
          package_id: string | null;
          new_amount: number;
          effective_at: string;
        }[];
      }>("/api/public/price-revisions");
      return data;
    },
    refetchInterval: PUBLIC_DATA_REFRESH_MS,
  });
  const { data: activeOffers = [] } = useQuery({
    queryKey: ["public-active-offers", tenantSlug],
    queryFn: async () => {
      const { data } = await apiRequest<{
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
      }>("/api/public/offers");
      return data;
    },
    refetchInterval: 10_000,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
  });

  const branches = branchesQuery.isError
    ? tenantSlug === "lush-beauty-salon"
      ? FALLBACK_PUBLIC_BRANCHES
      : []
    : (branchesQuery.data ?? (tenantSlug === "lush-beauty-salon" ? FALLBACK_PUBLIC_BRANCHES : []));

  const selectedBranch =
    branches.find((branch) => branch.id === selectedBranchId) ??
    branches.find((branch) => branch.name === selectedBranchName) ??
    branches[0];
  const { data: retailItems = [] } = useQuery({
    queryKey: ["public-retail", tenantSlug, selectedBranch?.id],
    enabled: !!selectedBranch?.id,
    queryFn: async () => {
      const { data } = await apiRequest<{
        data: {
          id: string;
          stock_qty: number;
          retail_products: { id: string; name: string; category: string; price: number };
        }[];
      }>(`/api/public/retail?branchId=${encodeURIComponent(selectedBranch!.id)}`);
      return data.filter((row) => row.stock_qty > 0);
    },
    refetchInterval: PUBLIC_DATA_REFRESH_MS,
  });

  useEffect(() => {
    const sharedBranch = branches.find((item) => item.id === selectedBranchId);
    const branch =
      sharedBranch ?? branches.find((item) => item.name === selectedBranchName) ?? branches[0];
    if (!branch) return;
    setSelectedBranchName(branch.name);
    if (branch.id !== selectedBranchId) selectBranch(branch.id);
  }, [branches, selectedBranchId, selectedBranchName, selectBranch]);

  const selectedBranchIndex = selectedBranch
    ? Math.max(
        0,
        branches.findIndex((branch) => branch.id === selectedBranch.id),
      )
    : 0;

  const changeBranch = (direction: number) => {
    if (branches.length <= 1) return;

    const nextIndex = (selectedBranchIndex + direction + branches.length) % branches.length;

    setSelectedBranchName(branches[nextIndex]!.name);
    selectBranch(branches[nextIndex]!.id);
  };

  const publicServices = servicesQuery.isError
    ? tenantSlug === "lush-beauty-salon"
      ? FALLBACK_PUBLIC_SERVICES
      : []
    : (servicesQuery.data ?? (tenantSlug === "lush-beauty-salon" ? FALLBACK_PUBLIC_SERVICES : []));
  const homeServices = publicServices.slice(0, 4);

  const isDiscountValid = (pkg: (typeof bridalPackages)[number]) => {
    if (pkg.discounted_price === null) return false;

    const today = new Date();
    const localToday = [
      today.getFullYear(),
      String(today.getMonth() + 1).padStart(2, "0"),
      String(today.getDate()).padStart(2, "0"),
    ].join("-");

    if (pkg.offer_start_date && pkg.offer_start_date > localToday) {
      return false;
    }

    if (pkg.offer_expiry_date && pkg.offer_expiry_date < localToday) {
      return false;
    }

    return Number(pkg.discounted_price) < Number(pkg.price);
  };
  // Home page par maximum 4 bridal packages show hongay
  const homeBridalPackages = bridalPackages.slice(0, 4);

  // Close gallery lightbox with Escape key
  useEffect(() => {
    if (lightbox === null) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setLightbox(null);
      }

      if (event.key === "ArrowRight") {
        setLightbox((current) => (current === null ? null : (current + 1) % gallery.length));
      }

      if (event.key === "ArrowLeft") {
        setLightbox((current) =>
          current === null ? null : (current - 1 + gallery.length) % gallery.length,
        );
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [lightbox]);

  return (
    <>
      {/* HERO */}
      <section className="relative isolate overflow-hidden bg-blush">
        <div className="pointer-events-none absolute -right-32 -top-32 size-96 rounded-full bg-primary/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-32 size-96 rounded-full bg-gold/10 blur-3xl" />

        <div className="relative mx-auto grid items-center gap-12 page-shell py-14 md:grid-cols-2 md:py-20 lg:py-24">
          <div className="animate-rise">
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-card/70 px-4 py-2 text-xs font-medium tracking-wide text-primary shadow-soft">
              <Sparkles className="size-4" />
              RAWALPINDI'S BEAUTY DESTINATION
            </div>

            <p className="mt-7 font-script text-3xl text-primary md:text-4xl">
              Bridal artistry since 2010
            </p>

            <h1 className="mt-3 max-w-xl text-4xl leading-[1.13] md:text-5xl lg:text-6xl">
              Your Beauty,
              <br />
              Our <span className="text-gradient-gold">Passion.</span>
              <br />
              Your Special Day.
            </h1>

            <p className="mt-6 max-w-lg text-base leading-7 text-muted-foreground">
              From timeless bridal elegance to glamorous party looks, experience personalised beauty
              services at {salonName}.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <WhatsAppButton message={`Hi ${salonName}, I'd like to book an appointment.`} />

              <Link
                to="/services"
                className="inline-flex min-h-11 items-center gap-2 rounded-full border border-primary px-6 py-3 text-sm font-semibold text-secondary-foreground transition-all hover:bg-accent"
              >
                Explore Services
                <ArrowRight className="size-4" />
              </Link>
            </div>

            <div className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-3 border-t border-primary/15 pt-6">
              <div>
                <p className="text-2xl font-semibold text-primary">15+</p>
                <p className="text-xs text-muted-foreground">Years of experience</p>
              </div>

              <div className="h-9 w-px bg-primary/20" />

              <div>
                <p className="text-2xl font-semibold text-primary">500+</p>
                <p className="text-xs text-muted-foreground">Happy brides</p>
              </div>

              <div className="h-9 w-px bg-primary/20" />

              <div>
                <p className="text-2xl font-semibold text-primary">{branches.length}</p>
                <p className="text-xs text-muted-foreground">Salon branches</p>
              </div>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-lg">
            <div className="absolute -inset-4 rotate-3 rounded-[2rem] border border-primary/20" />

            <div className="relative overflow-hidden rounded-[2rem] shadow-lift">
              <img
                src={heroBride}
                alt={`Pakistani bride with signature bridal makeup by ${salonName}`}
                width={1408}
                height={1600}
                fetchPriority="high"
                className="aspect-[4/5] w-full object-cover"
              />

              <div className="absolute inset-0 bg-gradient-to-t from-foreground/55 via-transparent to-transparent" />

              <div className="absolute bottom-0 left-0 right-0 p-6 text-white md:p-8">
                <p className="font-script text-3xl">Feel Beautiful</p>
                <p className="mt-1 text-sm text-white/85">Every look tells your story.</p>
              </div>

              <div className="absolute right-4 top-4 flex items-center gap-2 rounded-full border border-white/30 bg-card/90 px-4 py-2 text-xs font-semibold text-foreground shadow-soft">
                <Star className="size-4 fill-primary text-primary" />
                Bridal Excellence
              </div>
            </div>

            <div className="absolute -bottom-5 -left-5 hidden rounded-2xl border border-border bg-card p-4 shadow-lift sm:block">
              <div className="flex items-center gap-3">
                <div className="flex size-11 items-center justify-center rounded-full bg-accent">
                  <Crown className="size-5 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-semibold">Your Special Look</p>
                  <p className="text-xs text-muted-foreground">Crafted with care</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* QUICK INFORMATION */}
      <section className="relative z-10 border-y border-border bg-card">
        <div className="mx-auto grid gap-5 page-shell py-6 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent">
              <MapPin className="size-5 text-primary" />
            </div>
            <div>
              <p className="text-sm font-semibold">Our Locations</p>
              <p className="text-xs text-muted-foreground">{branches.length} branches available</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent">
              <Clock className="size-5 text-primary" />
            </div>
            <div>
              <p className="text-sm font-semibold">Opening Hours</p>
              <p className="text-xs text-muted-foreground">
                {selectedBranch?.hours ?? SALON.hours}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent">
              <Phone className="size-5 text-primary" />
            </div>
            <div>
              <p className="text-sm font-semibold">Call Us</p>
              {selectedBranch ? (
                <a
                  href={selectedBranch.phoneHref}
                  className="text-xs text-muted-foreground transition-colors hover:text-primary"
                >
                  {selectedBranch.phone}
                </a>
              ) : (
                <p className="text-xs text-muted-foreground">Contact our salon</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent">
              <MessageCircle className="size-5 text-primary" />
            </div>
            <div>
              <p className="text-sm font-semibold">Easy Booking</p>
              <p className="text-xs text-muted-foreground">Book directly on WhatsApp</p>
            </div>
          </div>
        </div>
      </section>

      {activeOffers.length > 0 && (
        <section className="mx-auto page-shell py-10">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="font-script text-3xl text-primary">A little something special</p>
              <h2 className="mt-1 text-2xl font-semibold">Current offers</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Live salon offers update automatically. Choose an offer while booking.
              </p>
            </div>
            <span className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-primary">
              <Sparkles className="size-3.5" /> Offers & deals
            </span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {activeOffers.map((offer) => {
              const service = publicServices.find((item) => item.id === offer.service_id);
              const discount = service
                ? offer.discount_type === "percent"
                  ? Math.round((service.amount * offer.discount_value) / 100)
                  : offer.discount_type === "fixed"
                    ? Math.min(service.amount, offer.discount_value)
                    : 0
                : null;
              return (
                <article
                  key={offer.id}
                  className="rounded-2xl border border-primary/25 bg-card p-5 shadow-sm transition-shadow hover:shadow-md"
                >
                  {offer.image_url && (
                    <img
                      src={offer.image_url}
                      alt={`${offer.title} offer`}
                      className="mb-4 h-48 w-full rounded-xl object-cover"
                      loading="lazy"
                    />
                  )}
                  <p className="inline-flex rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-primary">
                    Limited time offer
                  </p>
                  <h2 className="mt-2 text-xl font-semibold">{offer.title}</h2>
                  {!!offer.description &&
                    offer.description.toLowerCase() !== offer.gift.toLowerCase() && (
                      <p className="mt-2 text-sm text-muted-foreground">{offer.description}</p>
                    )}
                  <p className="mt-3 font-semibold text-primary">
                    {offer.discount_type === "percent"
                      ? `${offer.discount_value}% off`
                      : offer.discount_type === "fixed"
                        ? `Rs. ${offer.discount_value.toLocaleString()} off`
                        : offer.gift}
                  </p>
                  {offer.service_id && (
                    <p className="mt-1 text-sm font-medium">
                      Service: {service?.name ?? "Selected service"}
                    </p>
                  )}
                  {service && discount !== null && offer.discount_type !== "deal" && (
                    <p className="mt-2 text-sm">
                      <span className="text-muted-foreground line-through">
                        {formatPrice(service.amount)}
                      </span>{" "}
                      <span className="font-semibold">
                        → {formatPrice(service.amount - discount)}
                      </span>
                    </p>
                  )}
                  {!offer.service_id && offer.discount_type !== "deal" && (
                    <p className="mt-2 text-xs text-muted-foreground">
                      Final price depends on the service you choose.
                    </p>
                  )}
                  {offer.terms && (
                    <p className="mt-2 whitespace-pre-wrap text-xs text-muted-foreground">
                      Terms: {offer.terms}
                    </p>
                  )}
                  <p className="mt-2 text-xs text-muted-foreground">
                    Valid {new Date(offer.starts_at).toLocaleDateString()} –{" "}
                    {new Date(offer.expires_at).toLocaleString()}
                  </p>
                  <Link
                    to="/booking"
                    search={offer.service_id ? { service: offer.service_id } : {}}
                    className="mt-4 inline-flex min-h-10 items-center justify-center rounded-full bg-primary px-4 text-sm font-medium text-primary-foreground"
                  >
                    Book this offer
                  </Link>
                </article>
              );
            })}
          </div>
        </section>
      )}
      {retailItems.length > 0 && (
        <section className="mx-auto page-shell pb-12">
          <div className="mb-5 flex items-end justify-between">
            <div>
              <p className="font-script text-3xl text-primary">Salon essentials</p>
              <h2 className="mt-1 text-2xl">Available at {selectedBranch?.name}</h2>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {retailItems.map((row) => (
              <article key={row.id} className="rounded-2xl border border-border bg-card p-5">
                <p className="text-xs uppercase tracking-wide text-muted-foreground">
                  {row.retail_products.category || "Salon product"}
                </p>
                <h3 className="mt-2 font-semibold">{row.retail_products.name}</h3>
                <p className="mt-2 font-medium text-primary">
                  {formatPrice(row.retail_products.price)}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">In stock at this branch</p>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* SERVICES */}
      <section className="mx-auto page-shell py-20">
        <Reveal>
          <div className="text-center">
            <p className="font-script text-3xl text-primary">Beauty & Care</p>
            <h2 className="mt-2 text-3xl md:text-4xl">Our Beauty Services</h2>
            <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-muted-foreground">
              Discover beauty services designed to make you feel confident, refreshed and beautiful
              for every occasion.
            </p>
          </div>
        </Reveal>

        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {homeServices.length > 0
            ? homeServices.map((service, index) => {
                return (
                  <Reveal key={service.id} delay={index * 70}>
                    <Link
                      to="/services"
                      className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card transition-all duration-300 hover:-translate-y-2 hover:shadow-lift"
                    >
                      <div className="relative h-48 overflow-hidden bg-accent">
                        {service.image ? (
                          <img
                            src={service.image}
                            alt={service.name}
                            loading="lazy"
                            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center">
                            <Sparkles className="size-12 text-primary/40" />
                          </div>
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-foreground/35 to-transparent" />
                        {service.category && (
                          <span className="absolute bottom-3 left-3 rounded-full bg-card/90 px-3 py-1 text-xs font-medium text-foreground">
                            {service.category.replaceAll("_", " ")}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-1 flex-col p-5">
                        <h3 className="text-lg font-semibold transition-colors group-hover:text-primary">
                          {service.name}
                        </h3>

                        <p className="mt-2 flex-1 text-sm leading-6 text-muted-foreground">
                          {service.summary || `Discover this beauty service at ${salonName}.`}
                        </p>

                        {service.duration && (
                          <p className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
                            <Clock className="size-3.5 text-primary" />
                            {service.duration}
                          </p>
                        )}

                        <div className="mt-5 flex items-center justify-between border-t border-border pt-4">
                          <span className="text-sm font-semibold text-primary">
                            {service.price ||
                              (service.amount > 0 ? formatPrice(service.amount) : "Ask for price")}
                          </span>
                          <ArrowRight className="size-4 text-primary transition-transform group-hover:translate-x-1" />
                        </div>
                      </div>
                    </Link>
                  </Reveal>
                );
              })
            : fallbackServices.map((service, index) => (
                <Reveal key={service.title} delay={index * 70}>
                  <Link
                    to="/services"
                    className="group flex h-full flex-col rounded-2xl border border-border bg-card p-6 transition-all duration-300 hover:-translate-y-2 hover:shadow-lift"
                  >
                    <div className="flex size-14 items-center justify-center rounded-2xl bg-accent transition-colors group-hover:bg-primary">
                      <service.icon className="size-7 text-primary transition-colors group-hover:text-primary-foreground" />
                    </div>

                    <h3 className="mt-5 text-xl font-semibold">{service.title}</h3>

                    <p className="mt-3 flex-1 text-sm leading-6 text-muted-foreground">
                      {service.copy}
                    </p>

                    <div className="mt-6 flex items-center justify-between border-t border-border pt-4">
                      <span className="text-sm font-semibold text-primary">{service.from}</span>
                      <ArrowRight className="size-4 text-primary transition-transform group-hover:translate-x-1" />
                    </div>
                  </Link>
                </Reveal>
              ))}
        </div>

        <div className="mt-10 text-center">
          <Link
            to="/services"
            className="inline-flex min-h-12 items-center gap-2 rounded-full border border-primary px-7 text-sm font-semibold transition-all hover:bg-accent"
          >
            View All Services
            <ArrowRight className="size-4" />
          </Link>
        </div>
      </section>

      {/* BRIDAL PACKAGES */}

      {/* BRIDAL PACKAGES */}
      {(packagesLoading || packagesError || bridalPackages.length > 0) && (
        <section className="relative overflow-hidden bg-accent/40 py-16">
          <div className="pointer-events-none absolute -right-20 top-0 size-72 rounded-full bg-primary/10 blur-3xl" />

          <div className="relative mx-auto page-shell">
            <Reveal>
              <div className="text-center">
                <p className="font-script text-3xl text-primary">Your Dream Wedding Look</p>

                <h2 className="mt-2 text-3xl md:text-4xl">Bridal Packages</h2>

                <p className="mx-auto mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
                  Explore our specially designed bridal packages. From mehndi to walima, find the
                  perfect beauty experience for your unforgettable moments.
                </p>
              </div>
            </Reveal>

            {packagesLoading && (
              <SalonLoader message="Loading bridal experiences" className="mt-8" />
            )}

            {packagesError && (
              <div className="mt-8 rounded-2xl border border-border bg-card p-5 text-center text-sm text-muted-foreground">
                Bridal packages are temporarily unavailable.
              </div>
            )}

            {!packagesLoading && !packagesError && bridalPackages.length > 0 && (
              <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {bridalPackages.slice(0, 4).map((pkg, index) => {
                  const hasDiscount = isDiscountValid(pkg);
                  const priceRevision = upcomingPriceRevisions.find(
                    (item) => item.target_type === "bridal_package" && item.package_id === pkg.id,
                  );

                  const finalPrice = hasDiscount ? Number(pkg.discounted_price) : Number(pkg.price);

                  const whatsappMessage = `Hi ${salonName}, I am interested in the ${pkg.title} package priced at ${formatPrice(finalPrice)}. Please share more details and booking availability.`;

                  return (
                    <Reveal key={pkg.id} delay={index * 70}>
                      <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card transition-all duration-300 hover:-translate-y-1 hover:shadow-lift">
                        {/* Image */}
                        <div className="relative h-36 overflow-hidden bg-accent sm:h-40">
                          <img
                            src={pkg.image_url || heroBride}
                            alt={pkg.title}
                            loading="lazy"
                            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
                          />

                          <div className="absolute inset-0 bg-gradient-to-t from-foreground/45 to-transparent" />

                          {pkg.is_featured && (
                            <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-primary px-2.5 py-1 text-[10px] font-semibold text-primary-foreground shadow-sm">
                              <Star className="size-3 fill-current" />
                              Featured
                            </span>
                          )}

                          {hasDiscount && (
                            <span className="absolute right-3 top-3 rounded-full bg-destructive px-2.5 py-1 text-[10px] font-semibold text-white shadow-sm">
                              Special Offer
                            </span>
                          )}

                          <div className="absolute bottom-3 left-3">
                            <span className="rounded-full bg-card/90 px-2.5 py-1 text-[10px] font-medium text-foreground">
                              {pkg.category.replaceAll("_", " ")}
                            </span>
                          </div>
                        </div>

                        {/* Details */}
                        <div className="flex flex-1 flex-col p-4">
                          <h3 className="text-base font-semibold leading-5 transition-colors group-hover:text-primary">
                            {pkg.title}
                          </h3>

                          <p className="mt-2 line-clamp-2 min-h-10 text-xs leading-5 text-muted-foreground">
                            {pkg.description ||
                              "A beautiful experience crafted especially for your special day."}
                          </p>

                          {/* Price */}
                          <div className="mt-3 flex flex-wrap items-center gap-2">
                            <span className="text-lg font-bold text-primary">
                              {formatPrice(finalPrice)}
                            </span>

                            {hasDiscount && (
                              <span className="text-xs text-muted-foreground line-through">
                                {formatPrice(Number(pkg.price))}
                              </span>
                            )}
                          </div>
                          {priceRevision && (
                            <p className="mt-2 rounded-lg bg-amber-500/10 px-2.5 py-2 text-[11px] text-amber-800">
                              Price updates{" "}
                              {new Date(priceRevision.effective_at).toLocaleDateString("en-PK", {
                                timeZone: "Asia/Karachi",
                              })}{" "}
                              — book at current rate.
                            </p>
                          )}

                          {hasDiscount && pkg.offer_expiry_date && (
                            <p className="mt-1.5 flex items-center gap-1 text-[10px] text-destructive">
                              <CalendarDays className="size-3" />
                              Offer ends:{" "}
                              {new Date(`${pkg.offer_expiry_date}T00:00:00`).toLocaleDateString(
                                "en-PK",
                                {
                                  day: "numeric",
                                  month: "short",
                                  year: "numeric",
                                },
                              )}
                            </p>
                          )}

                          {pkg.duration && (
                            <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
                              <Clock className="size-3.5 text-primary" />
                              {pkg.duration}
                            </p>
                          )}

                          {/* Included Services */}
                          {pkg.included_services?.length > 0 && (
                            <div className="mt-3 border-t border-border pt-3">
                              <p className="mb-2 text-xs font-semibold">Package Includes</p>

                              <ul className="space-y-1.5">
                                {pkg.included_services.slice(0, 3).map((service, i) => (
                                  <li
                                    key={`${pkg.id}-${i}`}
                                    className="flex items-start gap-1.5 text-[11px] leading-4 text-muted-foreground"
                                  >
                                    <CheckCircle2 className="mt-0.5 size-3 shrink-0 text-primary" />
                                    <span>{service}</span>
                                  </li>
                                ))}
                              </ul>

                              {pkg.included_services.length > 3 && (
                                <p className="mt-1 text-[10px] font-medium text-primary">
                                  +{pkg.included_services.length - 3} more included
                                </p>
                              )}
                            </div>
                          )}

                          {/* Booking Buttons */}
                          <div className="mt-auto flex gap-2 border-t border-border pt-4">
                            <Link
                              to="/booking"
                              className="inline-flex min-h-10 flex-1 items-center justify-center gap-1 rounded-full bg-primary px-2 text-[11px] font-semibold text-primary-foreground transition-all hover:opacity-90"
                            >
                              <CalendarDays className="size-3.5" />
                              Book Now
                            </Link>

                            <a
                              href={`https://wa.me/${SALON.whatsapp}?text=${encodeURIComponent(
                                whatsappMessage,
                              )}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex min-h-10 flex-1 items-center justify-center gap-1 rounded-full border border-primary px-2 text-[11px] font-semibold text-primary transition-all hover:bg-accent"
                            >
                              <MessageCircle className="size-3.5" />
                              WhatsApp
                            </a>
                          </div>
                        </div>
                      </article>
                    </Reveal>
                  );
                })}
              </div>
            )}

            {/* View All Packages */}
            {!packagesLoading && !packagesError && bridalPackages.length > 4 && (
              <div className="mt-8 text-center">
                <Link
                  to="/bridal-packages"
                  className="inline-flex min-h-11 items-center gap-2 rounded-full border border-primary px-6 text-sm font-semibold transition-all hover:bg-accent"
                >
                  View All Bridal Packages
                  <ArrowRight className="size-4" />
                </Link>
              </div>
            )}
          </div>
        </section>
      )}

      {/* WHY CHOOSE US */}
      <section className="bg-card py-20">
        <div className="mx-auto page-shell">
          <Reveal>
            <div className="text-center">
              <p className="font-script text-3xl text-primary">The {salonName} Experience</p>
              <h2 className="mt-2 text-3xl md:text-4xl">Why Clients Choose {salonName}</h2>
              <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-muted-foreground">
                We believe every woman deserves to feel special. Our team focuses on quality,
                comfort and attention to every detail.
              </p>
            </div>
          </Reveal>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {trust.map((item, index) => (
              <Reveal key={item.title} delay={index * 70}>
                <div className="rounded-2xl border border-border bg-background p-6 text-center transition-all duration-300 hover:-translate-y-1 hover:shadow-lift">
                  <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-accent">
                    <item.icon className="size-7 text-primary" />
                  </div>
                  <h3 className="mt-5 text-lg font-semibold">{item.title}</h3>
                  <p className="mt-2 text-sm text-muted-foreground">{item.copy}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* GALLERY */}
      <section className="mx-auto page-shell py-20">
        <Reveal>
          <div className="flex flex-col items-center justify-between gap-4 text-center md:flex-row md:text-left">
            <div>
              <p className="font-script text-3xl text-primary">Beauty in Every Detail</p>
              <h2 className="mt-2 text-3xl md:text-4xl">Featured Work</h2>
              <p className="mt-3 max-w-xl text-sm leading-7 text-muted-foreground">
                A glimpse of bridal transformations, party looks and beautiful styling by our team.
              </p>
            </div>

            <Link
              to="/portfolio"
              className="inline-flex min-h-11 items-center gap-2 rounded-full border border-primary px-5 text-sm font-semibold transition-colors hover:bg-accent"
            >
              <Camera className="size-4" />
              Full Portfolio
              <ArrowRight className="size-4" />
            </Link>
          </div>
        </Reveal>

        <div className="mt-10 grid grid-cols-2 gap-3 md:grid-cols-3">
          {gallery.map((img, index) => (
            <Reveal key={img.alt} delay={index * 50}>
              <button
                type="button"
                onClick={() => setLightbox(index)}
                className="group relative block w-full overflow-hidden rounded-2xl bg-accent text-left"
                aria-label={`View larger: ${img.alt}`}
              >
                <img
                  src={img.src}
                  alt={img.alt}
                  loading="lazy"
                  width={900}
                  height={1100}
                  className="h-52 w-full object-cover transition-transform duration-700 group-hover:scale-110 md:h-80"
                />
                <div className="absolute inset-0 bg-foreground/0 transition-colors duration-300 group-hover:bg-foreground/20" />
                <div className="absolute bottom-3 right-3 flex size-9 translate-y-2 items-center justify-center rounded-full bg-card/90 opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
                  <Camera className="size-4 text-primary" />
                </div>
              </button>
            </Reveal>
          ))}
        </div>
      </section>

      {/* IMAGE LIGHTBOX */}
      {lightbox !== null && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-foreground/90 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Gallery image preview"
          onClick={() => setLightbox(null)}
        >
          <button
            type="button"
            aria-label="Close image"
            onClick={() => setLightbox(null)}
            className="absolute right-5 top-5 z-10 inline-flex size-11 items-center justify-center rounded-full bg-card text-foreground transition-colors hover:bg-accent"
          >
            <X className="size-5" />
          </button>

          <button
            type="button"
            aria-label="Previous image"
            onClick={(event) => {
              event.stopPropagation();
              setLightbox((lightbox - 1 + gallery.length) % gallery.length);
            }}
            className="absolute left-3 top-1/2 z-10 flex size-10 -translate-y-1/2 items-center justify-center rounded-full bg-card/90 text-foreground md:left-6"
          >
            <ChevronLeft className="size-6" />
          </button>

          <img
            src={gallery[lightbox]!.src}
            alt={gallery[lightbox]!.alt}
            onClick={(event) => event.stopPropagation()}
            className="max-h-[85vh] max-w-full rounded-2xl object-contain shadow-lift"
          />

          <button
            type="button"
            aria-label="Next image"
            onClick={(event) => {
              event.stopPropagation();
              setLightbox((lightbox + 1) % gallery.length);
            }}
            className="absolute right-3 top-1/2 z-10 flex size-10 -translate-y-1/2 items-center justify-center rounded-full bg-card/90 text-foreground md:right-6"
          >
            <ChevronRight className="size-6" />
          </button>
        </div>
      )}

      {/* TESTIMONIALS */}
      <section className="bg-blush py-20">
        <div className="mx-auto page-shell">
          <Reveal>
            <div className="text-center">
              <p className="font-script text-3xl text-primary">Kind Words</p>
              <h2 className="mt-2 text-3xl md:text-4xl">What Our Clients Say</h2>
              <p className="mt-3 text-sm text-muted-foreground">
                Every smile and every special moment means a lot to us.
              </p>
            </div>
          </Reveal>

          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {testimonials.map((testimonial, index) => (
              <Reveal key={testimonial.name} delay={index * 80}>
                <figure className="flex h-full flex-col rounded-2xl border border-border/70 bg-card p-7 shadow-soft">
                  <div className="flex gap-1 text-gold" aria-label="5 out of 5 stars">
                    {Array.from({ length: 5 }).map((_, starIndex) => (
                      <Star key={starIndex} className="size-4 fill-current" aria-hidden />
                    ))}
                  </div>

                  <blockquote className="mt-5 flex-1 text-sm leading-7 text-muted-foreground">
                    "{testimonial.quote}"
                  </blockquote>

                  <figcaption className="mt-6 flex items-center gap-3 border-t border-border pt-5">
                    <div className="flex size-10 items-center justify-center rounded-full bg-accent font-semibold text-primary">
                      {testimonial.name.charAt(0)}
                    </div>
                    <div>
                      <p className="text-sm font-semibold">{testimonial.name}</p>
                      <p className="text-xs text-muted-foreground">{testimonial.area}</p>
                    </div>
                  </figcaption>
                </figure>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* BRANCHES */}
      <section className="relative overflow-hidden bg-card py-20">
        <div className="mx-auto page-shell">
          <Reveal>
            <div className="text-center">
              <p className="font-script text-3xl text-primary">Visit {salonName}</p>
              <h2 className="mt-2 text-3xl md:text-4xl">Find Your Nearest Branch</h2>
              <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-muted-foreground">
                Choose your preferred location and plan your next visit. Our team is ready to
                welcome you.
              </p>
            </div>
          </Reveal>

          {selectedBranch && (
            <>
              <div className="relative mx-auto mt-12 max-w-5xl">
                <div
                  key={selectedBranch.id}
                  className="grid animate-rise overflow-hidden rounded-3xl border border-border bg-background shadow-soft md:grid-cols-2"
                >
                  <div className="flex flex-col justify-center p-6 md:p-9">
                    <div className="flex items-center gap-2 text-primary">
                      <MapPin className="size-5" />
                      <span className="text-sm font-semibold">
                        Branch {selectedBranchIndex + 1} of {branches.length}
                      </span>
                    </div>

                    <h3 className="mt-4 text-2xl font-semibold md:text-3xl">
                      {selectedBranch.name}
                    </h3>

                    <p className="mt-3 text-sm leading-7 text-muted-foreground">
                      Visit your nearest {salonName} location for personalised beauty services and a
                      welcoming salon experience.
                    </p>

                    <div className="mt-7 space-y-5">
                      <div className="flex items-start gap-3">
                        <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent">
                          <MapPin className="size-5 text-primary" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold">Branch Address</p>
                          <p className="mt-1 text-sm leading-6 text-muted-foreground">
                            {selectedBranch.address}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent">
                          <Phone className="size-5 text-primary" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold">Contact Number</p>
                          <a
                            href={selectedBranch.phoneHref}
                            className="mt-1 text-sm text-muted-foreground transition-colors hover:text-primary"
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
                          <p className="text-sm font-semibold">Opening Hours</p>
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
                        className="inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground transition-all hover:-translate-y-0.5 hover:opacity-90"
                      >
                        <Navigation className="size-4" />
                        Get Directions
                      </a>

                      <a
                        href={selectedBranch.phoneHref}
                        className="inline-flex min-h-11 items-center gap-2 rounded-full border border-primary px-5 text-sm font-semibold transition-colors hover:bg-accent"
                      >
                        <Phone className="size-4" />
                        Call Branch
                      </a>
                    </div>
                  </div>

                  <div className="relative min-h-[320px] overflow-hidden bg-accent/30 md:min-h-[480px]">
                    <iframe
                      key={selectedBranch.id}
                      title={`${selectedBranch.name} location on Google Maps`}
                      src={selectedBranch.mapEmbed}
                      loading="lazy"
                      className="absolute inset-0 size-full border-0"
                      referrerPolicy="no-referrer-when-downgrade"
                      allowFullScreen
                    />
                    <div className="absolute bottom-4 left-4 rounded-full border border-border bg-card/95 px-4 py-2 text-xs font-semibold shadow-soft">
                      <MapPin className="mr-1 inline size-3.5 text-primary" />
                      {selectedBranch.name}
                    </div>
                  </div>
                </div>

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

              {branches.length > 1 && (
                <>
                  <div className="mt-8 flex items-center justify-center gap-3">
                    {branches.map((branch, index) => (
                      <button
                        key={branch.id}
                        type="button"
                        onClick={() => {
                          setSelectedBranchName(branch.name);
                          selectBranch(branch.id);
                        }}
                        aria-label={`Show ${branch.name}`}
                        aria-current={selectedBranchIndex === index ? "true" : undefined}
                        className={`h-2.5 rounded-full transition-all duration-300 ${
                          selectedBranchIndex === index
                            ? "w-9 bg-primary"
                            : "w-2.5 bg-primary/25 hover:bg-primary/60"
                        }`}
                      />
                    ))}
                  </div>

                  <div className="mt-5 flex flex-wrap justify-center gap-2">
                    {branches.map((branch) => (
                      <button
                        key={branch.id}
                        type="button"
                        onClick={() => {
                          setSelectedBranchName(branch.name);
                          selectBranch(branch.id);
                        }}
                        className={`rounded-full border px-4 py-2 text-xs font-medium transition-all ${
                          selectedBranch.id === branch.id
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
            </>
          )}
        </div>
      </section>

      {/* TEAM */}
      <TeamSection />

      {/* 360 TOUR */}
      <section className="bg-accent/50 py-20">
        <div className="mx-auto page-shell">
          <Reveal>
            <div className="text-center">
              <p className="font-script text-3xl text-primary">Virtual Visit</p>
              <h2 className="mt-2 text-3xl md:text-4xl">Explore Our Salon</h2>
              <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-muted-foreground">
                Take a virtual look inside our salon and experience the {salonName}
                Beauty Salon atmosphere.
              </p>
            </div>

            <div className="mt-7 flex justify-center gap-2">
              {tourScenes.map((room) => (
                <button
                  key={room.id}
                  type="button"
                  onClick={() => setActiveTourRoom(room.id)}
                  className={`min-h-10 rounded-full px-4 text-sm transition-colors ${
                    activeTourScene.id === room.id
                      ? "bg-primary text-primary-foreground"
                      : "border border-border bg-card hover:bg-accent"
                  }`}
                >
                  {room.label}
                </button>
              ))}
            </div>

            <div className="mt-4 overflow-hidden rounded-3xl shadow-lift">
              <InteractiveSalon3D room={activeTourScene.id} />
            </div>
            <p className="mt-3 text-center text-sm text-muted-foreground">{activeTourScene.text}</p>
            {tourQuery.isError && (
              <p className="mt-1 text-center text-xs text-muted-foreground">
                Showing saved tour details while the live salon API is unavailable.
              </p>
            )}

            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Link
                to="/tour"
                className="inline-flex min-h-12 items-center gap-2 rounded-full border border-primary px-6 text-sm font-semibold transition-colors hover:bg-card"
              >
                Explore Full Tour
                <ArrowRight className="size-4" />
              </Link>
              <Link
                to="/booking"
                search={{
                  service: activeTourScene.bookingServiceId,
                  ...(selectedBranchId ? { branch: selectedBranchId } : {}),
                }}
                className="inline-flex min-h-12 items-center gap-2 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground transition-colors hover:opacity-90"
              >
                Book this service
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="relative overflow-hidden">
        <img
          src={salonInterior}
          alt={`Interior of ${salonName}`}
          loading="lazy"
          width={1408}
          height={1008}
          className="h-[380px] w-full object-cover md:h-[420px]"
        />

        <div className="absolute inset-0 flex flex-col items-center justify-center bg-foreground/65 px-4 text-center">
          <p className="font-script text-3xl text-white">Your Beauty Journey Starts Here</p>

          <h2 className="mt-3 text-3xl font-semibold text-white md:text-5xl">
            Ready to Look Your Best?
          </h2>

          <p className="mt-4 max-w-xl text-sm leading-6 text-white/85">
            Book your appointment with {salonName} and let our team create a look you will always
            remember.
          </p>

          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <WhatsAppButton message={`Hi ${salonName}, I'd like to book an appointment.`} />
            <CallButton className="bg-card" />
          </div>

          <p className="mt-5 text-xs text-white/75">
            Walk-ins welcome · Bridal bookings recommended in advance
          </p>
        </div>
      </section>
    </>
  );
}
export const Route = createFileRoute("/")({
  component: Home,
});
