import heroBride from "@/assets/hero-bride.jpg";
import walimaBride from "@/assets/walima-bride.jpg";
import mehndiBride from "@/assets/mehndi-bride.jpg";
import partyMakeup from "@/assets/party-makeup.jpg";
import softGlam from "@/assets/soft-glam.jpg";
import hairStyling from "@/assets/hair-styling.jpg";
import salonInterior from "@/assets/salon-interior.jpg";
import teamWorking from "@/assets/team-working.jpg";

export type ServiceItem = {
  id: string;
  name: string;
  price: string;
  /** Base amount in PKR used for advance payment calculation. */
  amount: number;
  duration: string;
  image: string;
  summary: string;
  includes: string[];
  upcomingPriceAt?: string;
  upcomingPriceAmount?: number;
};

export type ServiceCategory = {
  title: string;
  note?: string;
  items: ServiceItem[];
};

export const SERVICE_CATEGORIES: ServiceCategory[] = [
  {
    title: "Bridal Services",
    note: "Every bridal package includes a trial session, premium products and a touch-up kit.",
    items: [
      {
        id: "signature-bridal",
        name: "Lush Signature Bridal Makeup",
        price: "Rs. 25,000",
        amount: 25000,
        duration: "3 – 4 hours",
        image: heroBride,
        summary:
          "Our complete bridal transformation — HD base, hand-crafted eye work, dupatta setting and camera-tested finish that holds through the full function.",
        includes: [
          "Pre-wedding trial session",
          "HD airbrush base + long-wear setting",
          "Bridal hairstyling & dupatta draping",
          "Lashes, jewellery setting and touch-up kit",
        ],
      },
      {
        id: "engagement",
        name: "Engagement Makeup",
        price: "Rs. 15,000",
        amount: 15000,
        duration: "2 – 3 hours",
        image: softGlam,
        summary:
          "Soft, luminous glam designed for close-up photography — polished but never heavy, perfect for ring ceremonies.",
        includes: ["Dewy HD base", "Soft smokey or shimmer eyes", "Hairstyling of your choice", "Lashes included"],
      },
      {
        id: "walima",
        name: "Walima Makeup",
        price: "Rs. 18,000",
        amount: 18000,
        duration: "3 hours",
        image: walimaBride,
        summary:
          "A refined, elegant walima look with a lighter base than the barat day and hair styled for evening lighting.",
        includes: ["Matte or satin HD base", "Neutral glam eyes", "Bun / open-hair styling", "Saree or gown draping"],
      },
      {
        id: "mehndi",
        name: "Mehndi Makeup",
        price: "Rs. 12,000",
        amount: 12000,
        duration: "2 hours",
        image: mehndiBride,
        summary:
          "Bright, colourful and sweat-proof — built for dancing, outdoor lighting and long mehndi nights.",
        includes: ["Transfer-proof base", "Colour-matched eyes to your outfit", "Braid or floral hairstyling", "Jewellery setting"],
      },
    ],
  },
  {
    title: "Party & Event Makeup",
    items: [
      {
        id: "party",
        name: "Party Makeup",
        price: "Rs. 8,000 – 12,000",
        amount: 10000,
        duration: "1.5 hours",
        image: partyMakeup,
        summary: "Event-ready glam for weddings you're attending, birthdays and dinners — done in about ninety minutes.",
        includes: ["Skin prep & base", "Eye look of your choice", "Blow-dry or simple styling", "Lashes"],
      },
      {
        id: "reception",
        name: "Reception Makeup",
        price: "Rs. 10,000",
        amount: 10000,
        duration: "2 hours",
        image: softGlam,
        summary: "A statement evening look with sculpted contour and long-wear finish for reception halls and stage lighting.",
        includes: ["Full coverage HD base", "Contour & highlight", "Styled hair", "Lashes"],
      },
      {
        id: "photoshoot",
        name: "Photo Shoot Makeup",
        price: "Rs. 15,000",
        amount: 15000,
        duration: "2 – 3 hours",
        image: teamWorking,
        summary: "Camera-first makeup for brand, fashion or pre-wedding shoots, with on-set touch-ups available.",
        includes: ["Flash-tested base", "Up to two looks", "Hair styling", "On-set touch-ups (studio in Rawalpindi)"],
      },
    ],
  },
  {
    title: "Hair Services",
    items: [
      {
        id: "bridal-hair",
        name: "Hair Styling (Bridal)",
        price: "Rs. 10,000",
        amount: 10000,
        duration: "1.5 hours",
        image: hairStyling,
        summary: "Structured bridal buns, volume sets and open-hair styling built to hold under a heavy dupatta.",
        includes: ["Wash & blow-dry", "Bun / curls / braid work", "Extensions setting", "Dupatta pinning"],
      },
      {
        id: "treatments",
        name: "Hair Treatments (Keratin, Botox)",
        price: "Rs. 15,000 – 25,000",
        amount: 18000,
        duration: "3 – 4 hours",
        image: hairStyling,
        summary: "Smoothing and repair treatments using salon-grade formulas, priced by hair length and density.",
        includes: ["Consultation & strand test", "Keratin or hair botox", "Sealing blow-dry", "Aftercare guidance"],
      },
      {
        id: "coloring",
        name: "Hair Coloring",
        price: "Rs. 8,000+",
        amount: 8000,
        duration: "2 – 4 hours",
        image: hairStyling,
        summary: "Global colour, balayage and root touch-ups with ammonia-free options available.",
        includes: ["Colour consultation", "Application & processing", "Toner", "Finishing blow-dry"],
      },
      {
        id: "cuts",
        name: "Cuts & Trims",
        price: "Rs. 1,500",
        amount: 1500,
        duration: "45 minutes",
        image: salonInterior,
        summary: "Precision cuts, layers and fringe shaping finished with a styled blow-dry.",
        includes: ["Wash", "Cut / layering", "Blow-dry finish"],
      },
    ],
  },
  {
    title: "Skincare & Facials",
    items: [
      {
        id: "classic-facial",
        name: "Classic Facial",
        price: "Rs. 3,500",
        amount: 3500,
        duration: "1 hour",
        image: salonInterior,
        summary: "A deep-cleansing facial for everyday glow — cleanse, exfoliate, steam, extract and mask.",
        includes: ["Double cleanse", "Steam & extraction", "Massage", "Mask & moisturiser"],
      },
      {
        id: "gold-facial",
        name: "Gold Facial",
        price: "Rs. 5,000",
        amount: 5000,
        duration: "1.25 hours",
        image: softGlam,
        summary: "Brightening 24k gold facial best taken a week before an event for an even, lit-from-within finish.",
        includes: ["Gold serum & mask", "Lymphatic massage", "Brightening ampoule", "SPF finish"],
      },
      {
        id: "diamond-facial",
        name: "Diamond Facial",
        price: "Rs. 7,000",
        amount: 7000,
        duration: "1.5 hours",
        image: walimaBride,
        summary: "Our premium bridal-prep facial with microdermabrasion polish for smooth, makeup-ready skin.",
        includes: ["Diamond microdermabrasion", "Serum infusion", "Face & shoulder massage", "Cooling mask"],
      },
      {
        id: "acne",
        name: "Acne Treatment",
        price: "Rs. 4,500",
        amount: 4500,
        duration: "1 hour",
        image: salonInterior,
        summary: "A targeted clean-up for active breakouts with gentle extraction and calming actives.",
        includes: ["Skin analysis", "Safe extraction", "Anti-bacterial mask", "Home-care plan"],
      },
    ],
  },
  {
    title: "Additional Services",
    items: [
      {
        id: "mani-pedi",
        name: "Manicure / Pedicure",
        price: "Rs. 2,000",
        amount: 2000,
        duration: "1 hour",
        image: salonInterior,
        summary: "Nail shaping, cuticle care, scrub and massage with polish of your choice.",
        includes: ["Soak & scrub", "Cuticle work", "Massage", "Polish"],
      },
      {
        id: "waxing",
        name: "Waxing (Full Body)",
        price: "Rs. 3,500",
        amount: 3500,
        duration: "1.5 hours",
        image: salonInterior,
        summary: "Full-body waxing with disposable applicators and a soothing post-wax gel.",
        includes: ["Arms, legs, underarms", "Full back optional", "Sensitive-skin wax available"],
      },
      {
        id: "threading",
        name: "Threading",
        price: "Rs. 500",
        amount: 500,
        duration: "20 minutes",
        image: softGlam,
        summary: "Brow shaping and face threading by artists who map the brow to your face shape.",
        includes: ["Brow mapping", "Upper lip / chin optional", "Aloe finish"],
      },
      {
        id: "lashes",
        name: "Eyelash Extensions",
        price: "Rs. 4,000",
        amount: 4000,
        duration: "1.5 hours",
        image: partyMakeup,
        summary: "Classic or hybrid lash sets that last three to four weeks with proper aftercare.",
        includes: ["Lash mapping", "Classic or hybrid set", "Aftercare kit"],
      },
    ],
  },
];

export const ALL_SERVICES: ServiceItem[] = SERVICE_CATEGORIES.flatMap((c) => c.items);

const SERVICE_IMAGES: Record<string, string> = {
  heroBride,
  walimaBride,
  mehndiBride,
  partyMakeup,
  softGlam,
  hairStyling,
  salonInterior,
  teamWorking,
};

export function resolveServiceImage(imageKey: string | null, serviceId: string) {
  if (imageKey && (/^(https?:|\/|data:)/i.test(imageKey))) return imageKey;
  if (imageKey && SERVICE_IMAGES[imageKey]) return SERVICE_IMAGES[imageKey]!;

  return ALL_SERVICES.find((service) => service.id === serviceId)?.image ?? salonInterior;
}
