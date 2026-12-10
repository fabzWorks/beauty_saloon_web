import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { X } from "lucide-react";
import heroBride from "@/assets/hero-bride.jpg";
import walimaBride from "@/assets/walima-bride.jpg";
import mehndiBride from "@/assets/mehndi-bride.jpg";
import partyMakeup from "@/assets/party-makeup.jpg";
import hairStyling from "@/assets/hair-styling.jpg";
import softGlam from "@/assets/soft-glam.jpg";
import salonInterior from "@/assets/salon-interior.jpg";
import { WhatsAppButton } from "@/features/site/components/WhatsAppButton";

export const Route = createFileRoute("/portfolio")({
  head: () => ({
    meta: [
      { title: "Portfolio | Bridal & Party Makeup Looks – Lush Beauty Salon Rawalpindi" },
      {
        name: "description",
        content:
          "Browse bridal, walima, mehndi, party and hair styling work by Hira Azhar at Lush Beauty Salon, Commercial Market Rawalpindi.",
      },
      { property: "og:title", content: "Portfolio – Lush Beauty Salon Rawalpindi" },
      { property: "og:description", content: "Real bridal and party makeup looks created at our Commercial Market branch." },
      { property: "og:url", content: "/portfolio" },
      { property: "og:type", content: "website" },
    ],
    links: [{ rel: "canonical", href: "/portfolio" }],
  }),
  component: PortfolioPage,
});

type Category = "Bridal" | "Party" | "Hair" | "Salon";

const items: { src: string; alt: string; cat: Category }[] = [
  { src: heroBride, alt: "Red and gold signature bridal makeup, Rawalpindi", cat: "Bridal" },
  { src: walimaBride, alt: "Pastel walima bridal makeup with elegant updo", cat: "Bridal" },
  { src: mehndiBride, alt: "Green and gold mehndi bridal look with floral jewellery", cat: "Bridal" },
  { src: softGlam, alt: "Soft glam bridal makeup close-up by Hira Azhar", cat: "Bridal" },
  { src: partyMakeup, alt: "Smokey eye party makeup for an evening event", cat: "Party" },
  { src: softGlam, alt: "Dewy party makeup with nude lips", cat: "Party" },
  { src: partyMakeup, alt: "Reception makeup with bold lips and statement jewellery", cat: "Party" },
  { src: hairStyling, alt: "Bridal hair styling with soft curls", cat: "Hair" },
  { src: hairStyling, alt: "Keratin treated glossy hair blow-dry finish", cat: "Hair" },
  { src: walimaBride, alt: "Braided bridal updo with hair accessories", cat: "Hair" },
  { src: salonInterior, alt: "Lush Beauty Salon styling stations and lighted mirrors", cat: "Salon" },
  { src: salonInterior, alt: "Reception area of Lush Beauty Salon Commercial Market", cat: "Salon" },
];

const filters = ["All", "Bridal", "Party", "Hair", "Salon"] as const;

function PortfolioPage() {
  const [filter, setFilter] = useState<(typeof filters)[number]>("All");
  const [open, setOpen] = useState<number | null>(null);

  const visible = useMemo(
    () => (filter === "All" ? items : items.filter((i) => i.cat === filter)),
    [filter],
  );

  return (
    <section className="mx-auto page-shell py-14">
      <div className="text-center">
        <p className="font-script text-3xl text-primary">Our Work</p>
        <h1 className="mt-2 text-4xl">Portfolio &amp; Gallery</h1>
        <p className="mx-auto mt-4 max-w-2xl text-muted-foreground">
          Bridal, party and hair transformations created at our Commercial Market branch in
          Rawalpindi.
        </p>
      </div>

      <div className="mt-8 flex flex-wrap justify-center gap-2">
        {filters.map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={
              "min-h-11 rounded-full border px-5 text-sm transition-colors " +
              (filter === f
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border hover:bg-accent")
            }
          >
            {f}
          </button>
        ))}
      </div>

      <div className="mt-8 grid gap-3 sm:grid-cols-2 md:grid-cols-3">
        {visible.map((img, i) => (
          <button
            key={img.alt}
            type="button"
            onClick={() => setOpen(i)}
            className="group overflow-hidden rounded-2xl"
            aria-label={`View larger: ${img.alt}`}
          >
            <img
              src={img.src}
              alt={img.alt}
              loading="lazy"
              width={900}
              height={1100}
              className="h-72 w-full object-cover transition-transform duration-500 group-hover:scale-105 md:h-96"
            />
          </button>
        ))}
      </div>

      <div className="mt-12 rounded-2xl bg-blush p-8 text-center">
        <h2 className="text-2xl">Love a look you see?</h2>
        <p className="mt-2 text-sm text-muted-foreground">Send us the reference on WhatsApp and we'll recreate it for you.</p>
        <WhatsAppButton className="mt-5" message="Hi, I saw a look on your portfolio page and would like to book something similar." />
      </div>

      {open !== null && visible[open] && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-foreground/80 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setOpen(null)}
        >
          <button
            type="button"
            aria-label="Close image"
            onClick={() => setOpen(null)}
            className="absolute top-5 right-5 inline-flex size-11 items-center justify-center rounded-full bg-card"
          >
            <X className="size-5" />
          </button>
          <img src={visible[open].src} alt={visible[open].alt} className="max-h-[85vh] w-auto rounded-2xl object-contain" />
        </div>
      )}
    </section>
  );
}
