import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { MapPin, Navigation, Share2 } from "lucide-react";
import { toast } from "sonner";
import salonPano from "@/assets/salon-pano.jpg";
import bridalPano from "@/assets/bridal-room-pano.jpg";
import { PanoViewer } from "@/features/site/components/PanoViewer";
import { InteractiveSalon3D } from "@/features/site/components/InteractiveSalon3D";
import { SALON } from "@/features/salon/model/config";
import { useSelectedBranch } from "@/features/salon/model/SelectedBranchProvider";
import { useSalonBranding } from "@/features/salon/model/useSalonBranding";
import { PUBLIC_DATA_REFRESH_MS } from "@/infrastructure/api/client";
import {
  FALLBACK_PUBLIC_TOUR,
  fetchPublicTour,
  PUBLIC_TOUR_QUERY_KEY,
} from "@/features/site/api/public-tour";

export const Route = createFileRoute("/tour")({
  validateSearch: (search: Record<string, unknown>): { room?: "floor" | "bridal" } =>
    search["room"] === "floor" || search["room"] === "bridal" ? { room: search["room"] } : {},
  head: () => ({
    meta: [
      { title: "Interactive 3D & 360° Salon Tour | Lush Beauty Salon Rawalpindi" },
      {
        name: "description",
        content:
          "Explore Lush Beauty Salon in an immersive, interactive 360° tour in Commercial Market, Rawalpindi.",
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

const PANORAMA_ASSETS = {
  "salon-pano": salonPano,
  "bridal-room-pano": bridalPano,
} as const;

function TourPage() {
  const { salonName, tenantSlug } = useSalonBranding();
  const { room } = Route.useSearch();
  const navigate = useNavigate({ from: "/tour" });
  const [active, setActive] = useState<"floor" | "bridal">("floor");
  const { selectedBranchId } = useSelectedBranch();
  const tourQuery = useQuery({
    queryKey: [...PUBLIC_TOUR_QUERY_KEY, tenantSlug],
    queryFn: fetchPublicTour,
    staleTime: 5 * 60_000,
    refetchInterval: PUBLIC_DATA_REFRESH_MS,
  });
  const scenes = tourQuery.data?.length ? tourQuery.data : FALLBACK_PUBLIC_TOUR;
  const activeRoom = room ?? active;
  const scene = scenes.find((item) => item.id === activeRoom) ?? scenes[0]!;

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
        {scenes.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setActive(s.id)}
            className={`min-h-11 rounded-full px-5 text-sm transition-colors ${
              activeRoom === s.id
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
        <InteractiveSalon3D room={scene.id} />
      </div>

      <div className="mt-6">
        <p className="mb-3 text-center text-sm font-semibold text-muted-foreground">
          More salon photos
        </p>
        <PanoViewer
          src={PANORAMA_ASSETS[scene.assetKey]}
          alt={scene.alt}
          className="h-[300px] md:h-[460px]"
        />
        <p className="mt-4 text-center text-sm text-muted-foreground">{scene.text}</p>
        {tourQuery.isError && (
          <p className="mt-2 text-center text-xs text-muted-foreground">
            Showing saved tour details while the live salon API is unavailable.
          </p>
        )}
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
          search={{
            service: scene.bookingServiceId,
            ...(selectedBranchId ? { branch: selectedBranchId } : {}),
          }}
          className="inline-flex min-h-12 items-center gap-2 rounded-full border border-primary px-6 text-sm font-medium"
        >
          <MapPin className="size-4" aria-hidden />
          Book this room
        </Link>
        <button
          type="button"
          onClick={async () => {
            const url = new URL(window.location.href);
            url.searchParams.set("room", scene.id);
            const shareData = {
              title: `${salonName} 360° Tour`,
              text: `Explore the ${scene.label} at ${salonName}.`,
              url: url.toString(),
            };
            try {
              if (navigator.share) {
                await navigator.share(shareData);
                return;
              }
              await navigator.clipboard.writeText(shareData.url);
              toast.success("Tour link copied");
            } catch (error) {
              if (error instanceof DOMException && error.name === "AbortError") return;
              toast.error("Could not share the tour link");
            }
          }}
          className="inline-flex min-h-12 items-center gap-2 rounded-full border border-border px-6 text-sm font-medium hover:bg-accent"
        >
          <Share2 className="size-4" aria-hidden />
          Share this room
        </button>
      </div>
    </section>
  );
}
