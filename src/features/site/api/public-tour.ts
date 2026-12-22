import { apiRequest } from "@/infrastructure/api/client";

export type PublicTourScene = {
  id: "floor" | "bridal";
  label: string;
  assetKey: "salon-pano" | "bridal-room-pano";
  bookingServiceId: string;
  alt: string;
  text: string;
};

export const PUBLIC_TOUR_QUERY_KEY = ["public-tour"] as const;

export const FALLBACK_PUBLIC_TOUR: PublicTourScene[] = [
  {
    id: "floor",
    label: "Styling Floor",
    assetKey: "salon-pano",
    bookingServiceId: "party",
    alt: "360 degree view of the Lush Beauty Salon styling floor with rose gold mirrors",
    text: "Six styling stations, rose gold mirrors and warm lighting tuned for makeup accuracy.",
  },
  {
    id: "bridal",
    label: "Bridal Room",
    assetKey: "bridal-room-pano",
    bookingServiceId: "signature-bridal",
    alt: "360 degree view of the private bridal makeup room at Lush Beauty Salon",
    text: "A private room for brides and family, with vanity lighting and space for your party.",
  },
];

export async function fetchPublicTour(): Promise<PublicTourScene[]> {
  const response = await apiRequest<{ data: { scenes: PublicTourScene[] } }>("/api/public/tour");
  return response.data.scenes;
}
