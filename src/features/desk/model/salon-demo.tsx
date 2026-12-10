import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import logo from "@/assets/logo.png";
import heroBride from "@/assets/hero-bride.jpg";
import walimaBride from "@/assets/walima-bride.jpg";
import mehndiBride from "@/assets/mehndi-bride.jpg";
import partyMakeup from "@/assets/party-makeup.jpg";
import softGlam from "@/assets/soft-glam.jpg";
import hairStyling from "@/assets/hair-styling.jpg";
import salonInterior from "@/assets/salon-interior.jpg";
import teamWorking from "@/assets/team-working.jpg";
import { SALON } from "@/features/salon/model/config";
import { SERVICE_CATEGORIES, type ServiceCategory, type ServiceItem } from "@/features/catalog/model/services";
import { TEAM, type TeamMember } from "@/features/salon/model/team";

const STORAGE_KEY = "lush-demo-salon-v1";
const SESSION_KEY = "lush-demo-session-v1";

export type Role = "admin" | "manager" | "staff";

export type Perm =
  | "dashboard"
  | "bookings"
  | "bookings.write"
  | "bookings.delete"
  | "branches"
  | "branches.write"
  | "services"
  | "services.write"
  | "gallery"
  | "gallery.write"
  | "reviews"
  | "reviews.write"
  | "team"
  | "team.write"
  | "offers"
  | "offers.write"
  | "content"
  | "settings";

const ALL_PERMS: Perm[] = [
  "dashboard",
  "bookings",
  "bookings.write",
  "bookings.delete",
  "branches",
  "branches.write",
  "services",
  "services.write",
  "gallery",
  "gallery.write",
  "reviews",
  "reviews.write",
  "team",
  "team.write",
  "offers",
  "offers.write",
  "content",
  "settings",
];

const ROLE_PERMS: Record<Role, Perm[]> = {
  admin: ALL_PERMS,
  manager: ALL_PERMS.filter((p) => p !== "settings"),
  staff: ["dashboard", "bookings", "bookings.write"],
};

export const DEMO_USERS: { email: string; password: string; name: string; role: Role }[] = [
  { email: "admin@lushbeauty.pk", password: "LushAdmin#2026", name: "Hira Azhar", role: "admin" },
  { email: "manager@lushbeauty.pk", password: "LushManager#2026", name: "Sana Malik", role: "manager" },
  { email: "staff@lushbeauty.pk", password: "LushStaff#2026", name: "Areeba Khan", role: "staff" },
];

export type Branch = {
  id: string;
  name: string;
  address: string;
  mapsLink: string;
  mapEmbed: string;
  phone: string;
  whatsapp: string;
  hours: string;
  image: string;
  active: boolean;
};

export type DemoService = {
  id: string;
  name: string;
  category: string;
  description: string;
  priceLabel: string;
  amount: number;
  duration: string;
  branchIds: string[];
  image: string;
  active: boolean;
  featured: boolean;
  includes: string[];
};

export type GalleryImage = {
  id: string;
  title: string;
  category: "Bridal" | "Party" | "Hair" | "Facial" | "Salon Interior" | "Before/After";
  branchId: string;
  image: string;
  order: number;
  active: boolean;
};

export type Review = {
  id: string;
  name: string;
  rating: number;
  text: string;
  service: string;
  branchId: string;
  area: string;
  date: string;
  status: "published" | "hidden";
};

export type DemoMember = {
  id: string;
  name: string;
  role: string;
  photo: string;
  bio: string;
  experience: string;
  branchId: string;
  instagram: string;
  facebook: string;
  active: boolean;
  specialties: string[];
  certifications: string[];
  languages: string;
  availability: string;
};

export type Offer = {
  id: string;
  title: string;
  description: string;
  priceLabel: string;
  discount: string;
  validFrom: string;
  validTo: string;
  branchId: string;
  image: string;
  active: boolean;
};

export type BookingStatus = "pending" | "confirmed" | "completed" | "cancelled";

export type DemoBooking = {
  id: string;
  customerName: string;
  phone: string;
  email: string;
  branchId: string;
  serviceId: string;
  serviceName: string;
  date: string;
  time: string;
  notes: string;
  adminNotes: string;
  status: BookingStatus;
  amount: number;
  createdAt: string;
};

export type Notice = {
  id: string;
  kind: "booking" | "cancelled" | "review" | "low-rating";
  title: string;
  body: string;
  at: string;
  read: boolean;
};

export type Settings = {
  salonName: string;
  logo: string;
  phonePrimary: string;
  phoneSecondary: string;
  whatsapp: string;
  email: string;
  instagram: string;
  facebook: string;
  tiktok: string;
  hours: string;
  onlineBooking: boolean;
  advanceDays: number;
};

export type SiteContent = {
  heroEyebrow: string;
  heroTitleBefore: string;
  heroTitleHighlight: string;
  heroTitleAfter: string;
  heroSubtitle: string;
  heroImage: string;
  aboutText: string;
  trustBadges: string[];
  footerText: string;
  footerCredit: string;
};

export type DemoState = {
  version: 1;
  settings: Settings;
  content: SiteContent;
  branches: Branch[];
  services: DemoService[];
  gallery: GalleryImage[];
  reviews: Review[];
  team: DemoMember[];
  offers: Offer[];
  bookings: DemoBooking[];
  notices: Notice[];
};

export type Session = { email: string; name: string; role: Role };

export const GALLERY_CATEGORIES: GalleryImage["category"][] = [
  "Bridal",
  "Party",
  "Hair",
  "Facial",
  "Salon Interior",
  "Before/After",
];

export const SERVICE_CATEGORY_OPTIONS = [
  "Bridal Services",
  "Party & Event Makeup",
  "Hair Services",
  "Skincare & Facials",
  "Additional Services",
  "Nails",
];

function dayOffset(days: number) {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function stamp(days: number) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString();
}

function uid(prefix: string) {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-4)}`;
}

export function telHref(phone: string) {
  const digits = phone.replace(/[^\d+]/g, "");
  return `tel:${digits}`;
}

export function branchName(branches: Branch[], id: string) {
  return branches.find((b) => b.id === id)?.name ?? "—";
}

const ALL_BRANCH_IDS = ["commercial", "pwd", "bahria"];

function buildSeed(): DemoState {
  const services: DemoService[] = SERVICE_CATEGORIES.flatMap((cat) =>
    cat.items.map((item) => ({
      id: item.id,
      name: item.name,
      category: cat.title,
      description: item.summary,
      priceLabel: item.price,
      amount: item.amount,
      duration: item.duration,
      branchIds: ALL_BRANCH_IDS,
      image: item.image,
      active: true,
      featured: ["signature-bridal", "party", "gold-facial", "bridal-hair", "mehndi"].includes(item.id),
      includes: item.includes,
    })),
  );

  const team: DemoMember[] = TEAM.map((m) => ({
    id: m.id,
    name: m.name,
    role: m.role,
    photo: m.img,
    bio: m.bio,
    experience: m.years,
    branchId:
      m.id === "sana-malik" ? "pwd" : m.id === "areeba-khan" ? "bahria" : m.id === "mahnoor-fatima" ? "pwd" : "commercial",
    instagram: m.id === "hira-azhar" ? "https://www.instagram.com/lushsalonofficial/" : "",
    facebook: "",
    active: true,
    specialties: m.specialties,
    certifications: m.certifications,
    languages: m.languages,
    availability: m.availability,
  }));

  return {
    version: 1,
    settings: {
      salonName: SALON.name,
      logo,
      phonePrimary: SALON.phonePrimary,
      phoneSecondary: SALON.phoneSecondary,
      whatsapp: SALON.whatsapp,
      email: SALON.email,
      instagram: SALON.social.instagram,
      facebook: SALON.social.facebook,
      tiktok: SALON.social.tiktok,
      hours: SALON.hours,
      onlineBooking: true,
      advanceDays: 90,
    },
    content: {
      heroEyebrow: "Bridal artistry since 2010",
      heroTitleBefore: "Rawalpindi's Premier",
      heroTitleHighlight: "Bridal & Party Makeup",
      heroTitleAfter: "Destination",
      heroSubtitle:
        "Serving Commercial Market, Satellite Town & all of Rawalpindi. Lush Beauty Salon by Hira Azhar — where every woman leaves feeling confident and beautiful.",
      heroImage: heroBride,
      aboutText:
        "At Lush Beauty Salon, we believe every woman deserves to feel confident and beautiful. Founded by Hira Azhar, a certified makeup artist with over 15 years of experience, we specialise in creating stunning bridal looks that last all day and night. Our team of professional stylists uses only premium international products to ensure you look and feel your absolute best.",
      trustBadges: [
        "15+ Years Experience",
        "Certified Professional Stylists",
        "Premium International Products",
        "500+ Happy Brides",
        "Strict Hygiene & Safety Protocols",
      ],
      footerText:
        "Rawalpindi's premier bridal & party makeup destination, serving Commercial Market and Satellite Town since 2010.",
      footerCredit: "Lush Beauty Salon – Commercial Market Branch, Rawalpindi.",
    },
    branches: [
      {
        id: "commercial",
        name: "Commercial Market, Rawalpindi",
        address: SALON.address,
        mapsLink: SALON.mapDirections,
        mapEmbed: SALON.mapEmbed,
        phone: SALON.phonePrimary,
        whatsapp: SALON.whatsapp,
        hours: SALON.hours,
        image: salonInterior,
        active: true,
      },
      {
        id: "pwd",
        name: "PWD, Islamabad",
        address: "Shop 14, Main Double Road, PWD Housing Society, Islamabad, Pakistan",
        mapsLink: "https://www.google.com/maps/dir/?api=1&destination=PWD+Housing+Society+Islamabad",
        mapEmbed: "https://www.google.com/maps?q=PWD+Housing+Society+Islamabad&output=embed",
        phone: "+92 333 5102241",
        whatsapp: "923335102241",
        hours: "Daily 11:00 AM – 8:00 PM",
        image: teamWorking,
        active: true,
      },
      {
        id: "bahria",
        name: "Bahria Town, Rawalpindi",
        address: "Phase 4 Civic Center, Bahria Town, Rawalpindi, Punjab, Pakistan",
        mapsLink: "https://www.google.com/maps/dir/?api=1&destination=Bahria+Town+Phase+4+Civic+Center+Rawalpindi",
        mapEmbed: "https://www.google.com/maps?q=Bahria+Town+Phase+4+Rawalpindi&output=embed",
        phone: "+92 333 4489012",
        whatsapp: "923334489012",
        hours: "Daily 10:00 AM – 7:00 PM",
        image: salonInterior,
        active: true,
      },
    ],
    services,
    gallery: [
      { id: "g1", title: "Red and gold Pakistani bridal makeup by Lush Beauty Salon Rawalpindi", category: "Bridal", branchId: "commercial", image: heroBride, order: 1, active: true },
      { id: "g2", title: "Soft pastel walima bridal makeup and updo hairstyle in Rawalpindi", category: "Bridal", branchId: "commercial", image: walimaBride, order: 2, active: true },
      { id: "g3", title: "Green and gold mehndi bridal makeup with floral jewellery", category: "Bridal", branchId: "bahria", image: mehndiBride, order: 3, active: true },
      { id: "g4", title: "Evening party makeup with smokey eyes at Commercial Market salon", category: "Party", branchId: "commercial", image: partyMakeup, order: 4, active: true },
      { id: "g5", title: "Soft glam bridal makeup close-up by Hira Azhar", category: "Bridal", branchId: "commercial", image: softGlam, order: 5, active: true },
      { id: "g6", title: "Bridal hair styling with soft curls at Lush Beauty Salon", category: "Hair", branchId: "pwd", image: hairStyling, order: 6, active: true },
      { id: "g7", title: "Dewy party makeup with nude lips", category: "Party", branchId: "pwd", image: softGlam, order: 7, active: true },
      { id: "g8", title: "Reception makeup with bold lips and statement jewellery", category: "Party", branchId: "bahria", image: partyMakeup, order: 8, active: true },
      { id: "g9", title: "Keratin treated glossy hair blow-dry finish", category: "Hair", branchId: "pwd", image: hairStyling, order: 9, active: true },
      { id: "g10", title: "Braided bridal updo with hair accessories", category: "Hair", branchId: "commercial", image: walimaBride, order: 10, active: true },
      { id: "g11", title: "Lush Beauty Salon styling stations and lighted mirrors", category: "Salon Interior", branchId: "commercial", image: salonInterior, order: 11, active: true },
      { id: "g12", title: "Reception area of Lush Beauty Salon Commercial Market", category: "Salon Interior", branchId: "pwd", image: salonInterior, order: 12, active: true },
      { id: "g13", title: "Gold facial glow before wedding week", category: "Facial", branchId: "bahria", image: softGlam, order: 13, active: true },
      { id: "g14", title: "Before and after bridal skin prep", category: "Before/After", branchId: "commercial", image: teamWorking, order: 14, active: true },
    ],
    reviews: [
      {
        id: "r1",
        name: "Fatima K.",
        rating: 5,
        text: "Best bridal makeup in Rawalpindi! Hira made me look like a dream on my wedding day. Highly recommend.",
        service: "Lush Signature Bridal Makeup",
        branchId: "bahria",
        area: "Bahria Town",
        date: "2026-11-02",
        status: "published",
      },
      {
        id: "r2",
        name: "Ayesha R.",
        rating: 5,
        text: "Amazing service and very professional. The salon is clean and hygienic. Will definitely come back!",
        service: "Party Makeup",
        branchId: "commercial",
        area: "Satellite Town",
        date: "2026-10-18",
        status: "published",
      },
      {
        id: "r3",
        name: "Mahnoor S.",
        rating: 5,
        text: "Booked my walima look on WhatsApp within minutes. The trial session made all the difference.",
        service: "Walima Makeup",
        branchId: "pwd",
        area: "Islamabad",
        date: "2026-11-21",
        status: "published",
      },
      {
        id: "r4",
        name: "Zainab A.",
        rating: 5,
        text: "Mehndi ka look bilkul perfect tha — colours outfit se match kar rahe thay aur base raat bhar set raha.",
        service: "Mehndi Makeup",
        branchId: "pwd",
        area: "PWD",
        date: "2026-11-28",
        status: "published",
      },
      {
        id: "r5",
        name: "Hania M.",
        rating: 4,
        text: "Facial ke baad skin glow kar rahi thi. Bahria branch bohot clean hai, staff bohot gentle thi.",
        service: "Gold Facial",
        branchId: "bahria",
        area: "Bahria Town",
        date: "2026-12-01",
        status: "published",
      },
      {
        id: "r6",
        name: "Sadia T.",
        rating: 2,
        text: "Saturday ko wait lamba ho gaya. Look theek tha lekin time pe start nahi hua.",
        service: "Party Makeup",
        branchId: "commercial",
        area: "Commercial Market",
        date: "2026-12-04",
        status: "hidden",
      },
    ],
    team,
    offers: [
      {
        id: "off-bridal",
        title: "December Bridal Week",
        description: "Signature bridal makeup, trial session aur touch-up kit. Limited slots is mahine.",
        priceLabel: "Rs. 22,000",
        discount: "Rs. 3,000 off",
        validFrom: "2026-12-01",
        validTo: "2026-12-31",
        branchId: "commercial",
        image: heroBride,
        active: true,
      },
      {
        id: "off-party",
        title: "Party Glam + Blow-dry",
        description: "Shaam ki function ke liye party makeup with blow-dry. PWD aur Bahria par walk-ins welcome.",
        priceLabel: "Rs. 9,500",
        discount: "Save Rs. 1,500",
        validFrom: "2026-12-01",
        validTo: "2027-01-15",
        branchId: "pwd",
        image: partyMakeup,
        active: true,
      },
    ],
    bookings: [
      {
        id: "b1",
        customerName: "Ayesha Khan",
        phone: "0300 5123487",
        email: "ayesha.khan@gmail.com",
        branchId: "commercial",
        serviceId: "signature-bridal",
        serviceName: "Lush Signature Bridal Makeup",
        date: dayOffset(0),
        time: "10:00 AM",
        notes: "Barat is next week. Please keep the trial notes from November.",
        adminNotes: "Trial done. Prefers a softer eye than the reference photo.",
        status: "pending",
        amount: 25000,
        createdAt: stamp(0),
      },
      {
        id: "b2",
        customerName: "Fatima Noor",
        phone: "0333 4412098",
        email: "",
        branchId: "pwd",
        serviceId: "party",
        serviceName: "Party Makeup",
        date: dayOffset(0),
        time: "04:00 PM",
        notes: "Walima guest. Outfit is maroon.",
        adminNotes: "",
        status: "confirmed",
        amount: 10000,
        createdAt: stamp(-1),
      },
      {
        id: "b3",
        customerName: "Sana Iqbal",
        phone: "0312 7786501",
        email: "sana.iqbal@yahoo.com",
        branchId: "bahria",
        serviceId: "gold-facial",
        serviceName: "Gold Facial",
        date: dayOffset(-1),
        time: "01:00 PM",
        notes: "Sensitive skin. No harsh peel.",
        adminNotes: "Completed. Suggested a second visit before the wedding.",
        status: "completed",
        amount: 5000,
        createdAt: stamp(-2),
      },
      {
        id: "b4",
        customerName: "Hira Bibi",
        phone: "0345 2201184",
        email: "",
        branchId: "commercial",
        serviceId: "treatments",
        serviceName: "Hair Treatments (Keratin, Botox)",
        date: dayOffset(-3),
        time: "11:30 AM",
        notes: "Had to travel. Please cancel.",
        adminNotes: "Client cancelled on WhatsApp.",
        status: "cancelled",
        amount: 18000,
        createdAt: stamp(-4),
      },
      {
        id: "b5",
        customerName: "Maham Ali",
        phone: "0301 6672340",
        email: "maham.ali@gmail.com",
        branchId: "pwd",
        serviceId: "mani-pedi",
        serviceName: "Manicure / Pedicure",
        date: dayOffset(3),
        time: "02:30 PM",
        notes: "Gel polish, nude shade.",
        adminNotes: "",
        status: "pending",
        amount: 2000,
        createdAt: stamp(-1),
      },
      {
        id: "b6",
        customerName: "Rabia Shah",
        phone: "0321 9094412",
        email: "",
        branchId: "bahria",
        serviceId: "walima",
        serviceName: "Walima Makeup",
        date: dayOffset(6),
        time: "11:30 AM",
        notes: "Family of three. Two party looks plus walima.",
        adminNotes: "Hold two extra artists.",
        status: "confirmed",
        amount: 18000,
        createdAt: stamp(-6),
      },
      {
        id: "b7",
        customerName: "Noor Fatima",
        phone: "0334 1182765",
        email: "noor.f@gmail.com",
        branchId: "commercial",
        serviceId: "engagement",
        serviceName: "Engagement Makeup",
        date: dayOffset(-12),
        time: "01:00 PM",
        notes: "",
        adminNotes: "Paid in full at the salon.",
        status: "completed",
        amount: 15000,
        createdAt: stamp(-14),
      },
    ],
    notices: [
      {
        id: "n1",
        kind: "booking",
        title: "New booking",
        body: "Ayesha Khan · Lush Signature Bridal Makeup · Commercial Market",
        at: stamp(0),
        read: false,
      },
      {
        id: "n2",
        kind: "cancelled",
        title: "Booking cancelled",
        body: "Hira Bibi cancelled keratin at Commercial Market.",
        at: stamp(-3),
        read: false,
      },
      {
        id: "n3",
        kind: "review",
        title: "New review",
        body: "Hania M. left a 4-star review for Gold Facial.",
        at: stamp(-6),
        read: true,
      },
      {
        id: "n4",
        kind: "low-rating",
        title: "Low-rated review",
        body: "Sadia T. left 2 stars for Party Makeup. Hidden from the website.",
        at: stamp(-3),
        read: false,
      },
    ],
  };
}

const SEED = buildSeed();

export function publicCategories(services: DemoService[]): ServiceCategory[] {
  const notes: Record<string, string | undefined> = {
    "Bridal Services": "Every bridal package includes a trial session, premium products and a touch-up kit.",
  };
  const groups: ServiceCategory[] = [];
  for (const s of services) {
    if (!s.active) continue;
    let group = groups.find((c) => c.title === s.category);
    if (!group) {
      group = { title: s.category, note: notes[s.category], items: [] };
      groups.push(group);
    }
    const item: ServiceItem = {
      id: s.id,
      name: s.name,
      price: s.priceLabel,
      amount: s.amount,
      duration: s.duration,
      image: s.image,
      summary: s.description,
      includes: s.includes.length ? s.includes : [s.description],
    };
    group.items.push(item);
  }
  return groups;
}

export function publicTeam(members: DemoMember[]): TeamMember[] {
  return members
    .filter((m) => m.active)
    .map((m) => ({
      id: m.id,
      name: m.name,
      role: m.role,
      years: m.experience,
      img: m.photo,
      bio: m.bio,
      specialties: m.specialties,
      certifications: m.certifications,
      languages: m.languages,
      availability: m.availability,
    }));
}

export function activeGallery(gallery: GalleryImage[]) {
  return gallery.filter((g) => g.active).slice().sort((a, b) => a.order - b.order);
}

type PublicBookingInput = {
  customerName: string;
  phone: string;
  email?: string;
  branchId: string;
  serviceId: string;
  serviceName: string;
  date: string;
  time: string;
  notes?: string;
  amount: number;
};

type StoreValue = {
  state: DemoState;
  session: Session | null;
  login: (email: string, password: string) => string | null;
  logout: () => void;
  can: (perm: Perm) => boolean;
  resetDemo: () => void;
  markNoticesRead: () => void;
  upsertBranch: (branch: Branch) => void;
  deleteBranch: (id: string) => void;
  upsertService: (service: DemoService) => void;
  deleteService: (id: string) => void;
  upsertBooking: (booking: DemoBooking) => void;
  addPublicBooking: (input: PublicBookingInput) => void;
  deleteBooking: (id: string) => void;
  setBookingStatus: (id: string, status: BookingStatus) => void;
  setAdminNotes: (id: string, notes: string) => void;
  upsertGallery: (image: GalleryImage) => void;
  deleteGallery: (id: string) => void;
  upsertReview: (review: Review) => void;
  deleteReview: (id: string) => void;
  upsertMember: (member: DemoMember) => void;
  deleteMember: (id: string) => void;
  upsertOffer: (offer: Offer) => void;
  deleteOffer: (id: string) => void;
  saveContent: (content: SiteContent) => void;
  saveSettings: (settings: Settings) => void;
};

const SalonDemoContext = createContext<StoreValue | null>(null);

function notice(kind: Notice["kind"], title: string, body: string): Notice {
  return { id: uid("n"), kind, title, body, at: new Date().toISOString(), read: false };
}

export function SalonDemoProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<DemoState>(SEED);
  const [session, setSession] = useState<Session | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as DemoState;
        if (parsed?.version === 1 && Array.isArray(parsed.bookings) && parsed.settings && parsed.content) {
          setState(parsed);
        }
      }
      const sess = localStorage.getItem(SESSION_KEY);
      if (sess) setSession(JSON.parse(sess) as Session);
    } catch {
      /* keep seed */
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* quota — keep the in-memory demo */
    }
  }, [state, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    else localStorage.removeItem(SESSION_KEY);
  }, [session, hydrated]);

  const value = useMemo<StoreValue>(() => {
    const role = session?.role;
    return {
      state,
      session,
      login: (email, password) => {
        const user = DEMO_USERS.find(
          (u) => u.email.toLowerCase() === email.trim().toLowerCase() && u.password === password,
        );
        if (!user) return "Email or password is incorrect.";
        setSession({ email: user.email, name: user.name, role: user.role });
        return null;
      },
      logout: () => setSession(null),
      can: (perm) => (role ? ROLE_PERMS[role].includes(perm) : false),
      resetDemo: () => setState(buildSeed()),
      markNoticesRead: () =>
        setState((s) => ({ ...s, notices: s.notices.map((n) => ({ ...n, read: true })) })),
      upsertBranch: (branch) =>
        setState((s) => ({
          ...s,
          branches: s.branches.some((b) => b.id === branch.id)
            ? s.branches.map((b) => (b.id === branch.id ? branch : b))
            : [...s.branches, branch],
        })),
      deleteBranch: (id) => setState((s) => ({ ...s, branches: s.branches.filter((b) => b.id !== id) })),
      upsertService: (service) =>
        setState((s) => ({
          ...s,
          services: s.services.some((item) => item.id === service.id)
            ? s.services.map((item) => (item.id === service.id ? service : item))
            : [...s.services, service],
        })),
      deleteService: (id) => setState((s) => ({ ...s, services: s.services.filter((item) => item.id !== id) })),
      upsertBooking: (booking) =>
        setState((s) => {
          const exists = s.bookings.some((b) => b.id === booking.id);
          const prev = s.bookings.find((b) => b.id === booking.id);
          const notices = [...s.notices];
          if (!exists) {
            notices.unshift(notice("booking", "New booking", `${booking.customerName} · ${booking.serviceName}`));
          } else if (prev && prev.status !== "cancelled" && booking.status === "cancelled") {
            notices.unshift(notice("cancelled", "Booking cancelled", `${booking.customerName} · ${booking.serviceName}`));
          }
          return {
            ...s,
            notices,
            bookings: exists ? s.bookings.map((b) => (b.id === booking.id ? booking : b)) : [booking, ...s.bookings],
          };
        }),
      addPublicBooking: (input) =>
        setState((s) => ({
          ...s,
          bookings: [
            {
              id: uid("b"),
              customerName: input.customerName,
              phone: input.phone,
              email: input.email ?? "",
              branchId: input.branchId,
              serviceId: input.serviceId,
              serviceName: input.serviceName,
              date: input.date,
              time: input.time,
              notes: input.notes ?? "",
              adminNotes: "",
              status: "pending",
              amount: input.amount,
              createdAt: new Date().toISOString(),
            },
            ...s.bookings,
          ],
          notices: [
            notice("booking", "New booking", `${input.customerName} · ${input.serviceName}`),
            ...s.notices,
          ],
        })),
      deleteBooking: (id) => setState((s) => ({ ...s, bookings: s.bookings.filter((b) => b.id !== id) })),
      setBookingStatus: (id, status) =>
        setState((s) => {
          const current = s.bookings.find((b) => b.id === id);
          const notices = [...s.notices];
          if (current && current.status !== "cancelled" && status === "cancelled") {
            notices.unshift(notice("cancelled", "Booking cancelled", `${current.customerName} · ${current.serviceName}`));
          }
          return {
            ...s,
            notices,
            bookings: s.bookings.map((b) => (b.id === id ? { ...b, status } : b)),
          };
        }),
      setAdminNotes: (id, notes) =>
        setState((s) => ({
          ...s,
          bookings: s.bookings.map((b) => (b.id === id ? { ...b, adminNotes: notes } : b)),
        })),
      upsertGallery: (image) =>
        setState((s) => ({
          ...s,
          gallery: s.gallery.some((g) => g.id === image.id)
            ? s.gallery.map((g) => (g.id === image.id ? image : g))
            : [...s.gallery, image],
        })),
      deleteGallery: (id) => setState((s) => ({ ...s, gallery: s.gallery.filter((g) => g.id !== id) })),
      upsertReview: (review) =>
        setState((s) => {
          const exists = s.reviews.some((r) => r.id === review.id);
          const notices = [...s.notices];
          if (!exists) {
            notices.unshift(notice("review", "New review", `${review.name} left ${review.rating} stars for ${review.service}.`));
            if (review.rating <= 2) {
              notices.unshift(
                notice("low-rating", "Low-rated review", `${review.name} left ${review.rating} stars for ${review.service}.`),
              );
            }
          }
          return {
            ...s,
            notices,
            reviews: exists ? s.reviews.map((r) => (r.id === review.id ? review : r)) : [review, ...s.reviews],
          };
        }),
      deleteReview: (id) => setState((s) => ({ ...s, reviews: s.reviews.filter((r) => r.id !== id) })),
      upsertMember: (member) =>
        setState((s) => ({
          ...s,
          team: s.team.some((m) => m.id === member.id)
            ? s.team.map((m) => (m.id === member.id ? member : m))
            : [...s.team, member],
        })),
      deleteMember: (id) => setState((s) => ({ ...s, team: s.team.filter((m) => m.id !== id) })),
      upsertOffer: (offer) =>
        setState((s) => ({
          ...s,
          offers: s.offers.some((o) => o.id === offer.id)
            ? s.offers.map((o) => (o.id === offer.id ? offer : o))
            : [...s.offers, offer],
        })),
      deleteOffer: (id) => setState((s) => ({ ...s, offers: s.offers.filter((o) => o.id !== id) })),
      saveContent: (content) => setState((s) => ({ ...s, content })),
      saveSettings: (settings) => setState((s) => ({ ...s, settings })),
    };
  }, [state, session]);

  return <SalonDemoContext.Provider value={value}>{children}</SalonDemoContext.Provider>;
}

export function useSalonDemo() {
  const ctx = useContext(SalonDemoContext);
  if (!ctx) throw new Error("useSalonDemo must be used within SalonDemoProvider");
  return ctx;
}

export function newId(prefix: string) {
  return uid(prefix);
}

export function exportBookingsCsv(bookings: DemoBooking[], branches: Branch[]) {
  const headers = [
    "Customer",
    "Phone",
    "Email",
    "Branch",
    "Service",
    "Date",
    "Time",
    "Notes",
    "Status",
    "Admin notes",
    "Amount (PKR)",
  ];
  const lines = bookings.map((b) =>
    [
      b.customerName,
      b.phone,
      b.email,
      branchName(branches, b.branchId),
      b.serviceName,
      b.date,
      b.time,
      b.notes,
      b.status,
      b.adminNotes,
      b.amount,
    ]
      .map((value) => {
        const s = String(value ?? "");
        return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
      })
      .join(","),
  );
  const csv = [headers.join(","), ...lines].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `lush-bookings-${dayOffset(0)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function readImageFile(file: File) {
  const ok = ["image/jpeg", "image/png", "image/webp"];
  if (!ok.includes(file.type)) {
    throw new Error("Upload a JPG, PNG or WebP image.");
  }
  if (file.size > 1_800_000) {
    throw new Error("Image must be under 1.8 MB for this demo.");
  }
  const data = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not read that image."));
    reader.readAsDataURL(file);
  });
  return data;
}
