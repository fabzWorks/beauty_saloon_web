import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { MapPin, Navigation } from "lucide-react";
import salonPano from "@/assets/salon-pano.jpg";
import bridalPano from "@/assets/bridal-room-pano.jpg";
import { PanoViewer } from "@/features/site/components/PanoViewer";
import { InteractiveSalon3D } from "@/features/site/components/InteractiveSalon3D";
import { SALON } from "@/features/salon/model/config";

export const Route = createFileRoute("/tour")({
  head: () => ({
    meta: [
      { title: "Interactive 3D & 360° Salon Tour | Lush Beauty Salon Rawalpindi" },
      {
        name: "description",
        content:
          "Explore an interactive 3D salon concept and 360° photos of Lush Beauty Salon in Commercial Market, Rawalpindi.",
      },
      { property: "og:title", content: "360° Virtual Tour of Lush Beauty Salon Rawalpindi" },
      {
        property: "og:description",
        content: "Look around our styling floor and private bridal room before you visit.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "/tour" }],
  }),
  component: TourPage,
});

const SCENES = [
  {
    id: "floor",
    label: "Styling Floor",
    src: salonPano,
    alt: "360 degree view of the Lush Beauty Salon styling floor with rose gold mirrors",
    text: "Six styling stations, rose gold mirrors and warm lighting tuned for makeup accuracy.",
  },
  {
    id: "bridal",
    label: "Bridal Room",
    src: bridalPano,
    alt: "360 degree view of the private bridal makeup room at Lush Beauty Salon",
    text: "A private room for brides and family, with vanity lighting and space for your party.",
  },
] as const;

function TourPage() {
  const [active, setActive] = useState<(typeof SCENES)[number]["id"]>("floor");
  const scene = SCENES.find((s) => s.id === active)!;

  return (
    <section className="mx-auto page-shell py-14">
      <div className="text-center">
        <p className="font-script text-3xl text-primary">Step Inside</p>
        <h1 className="mt-2 text-4xl">360° Salon Tour</h1>
        <p className="mx-auto mt-4 max-w-2xl text-muted-foreground">
          Explore the salon in an immersive 360° view. Drag to look around and zoom in for details.
        </p>
      </div>

      <div className="mt-8 flex justify-center gap-2">
        {SCENES.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setActive(s.id)}
            className={`min-h-11 rounded-full px-5 text-sm transition-colors ${
              active === s.id
                ? "bg-primary text-primary-foreground"
                : "border border-border hover:bg-accent"
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      <div className="mt-8">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-script text-2xl text-primary">Explore the salon</p>
            <h2 className="mt-1 text-2xl">Immersive 360° Tour</h2>
          </div>
          <p className="max-w-md text-xs text-muted-foreground sm:text-sm">
            Look around the room from every angle. This view uses the salon panorama for a realistic
            look, with interactive drag and zoom controls.
          </p>
        </div>
        <InteractiveSalon3D room={active} />
      </div>

      <div className="mt-6">
        <p className="mb-3 text-center text-sm font-semibold text-muted-foreground">
          More salon photos
        </p>
        <PanoViewer src={scene.src} alt={scene.alt} className="h-[300px] md:h-[460px]" />
        <p className="mt-4 text-center text-sm text-muted-foreground">{scene.text}</p>
      </div>

      <div className="mt-10 flex flex-wrap justify-center gap-3">
        <a
          href={SALON.mapDirections}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-12 items-center gap-2 rounded-full bg-primary px-6 text-sm font-medium text-primary-foreground"
        >
          <Navigation className="size-4" aria-hidden />
          Get directions
        </a>
        <Link
          to="/booking"
          className="inline-flex min-h-12 items-center gap-2 rounded-full border border-primary px-6 text-sm font-medium"
        >
          <MapPin className="size-4" aria-hidden />
          Book a visit
        </Link>
      </div>
    </section>
  );
}
