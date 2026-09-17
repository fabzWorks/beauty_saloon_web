import softGlam from "@/assets/soft-glam.jpg";
import hairStyling from "@/assets/hair-styling.jpg";
import walimaBride from "@/assets/walima-bride.jpg";
import partyMakeup from "@/assets/party-makeup.jpg";

export type TeamMember = {
  id: string;
  name: string;
  role: string;
  years: string;
  img: string;
  bio: string;
  specialties: string[];
  certifications: string[];
  languages: string;
  availability: string;
};

export const TEAM: TeamMember[] = [
  {
    id: "hira-azhar",
    name: "Hira Azhar",
    role: "Founder & Lead Bridal Artist",
    years: "15+ years",
    img: softGlam,
    bio: "Hira founded Lush Beauty Salon after more than a decade of bridal work across Rawalpindi and Islamabad. She personally leads every signature bridal booking, from the trial session to the final touch-up on the function day, and is known for bases that photograph cleanly under both daylight and stage lighting.",
    specialties: ["Signature bridal makeup", "HD & airbrush base", "Dupatta setting", "Skin-tone colour matching"],
    certifications: ["Certified by Depilex Beauty Academy", "Advanced HD Makeup, Lahore", "Best Bridal Makeup Rawalpindi 2024"],
    languages: "Urdu, English, Punjabi",
    availability: "Bridal bookings — book 2–3 months ahead",
  },
  {
    id: "sana-malik",
    name: "Sana Malik",
    role: "Senior Hair Stylist",
    years: "9 years",
    img: hairStyling,
    bio: "Sana handles all bridal hairstyling and chemical services. She builds structured buns and volume sets that survive a heavy dupatta and a full night of functions, and she runs our keratin and hair botox treatments with a strand test before every service.",
    specialties: ["Bridal buns & volume sets", "Keratin and hair botox", "Balayage & global colour", "Precision cuts"],
    certifications: ["Keratin Specialist Certification", "Colour Technician, Wella Studio"],
    languages: "Urdu, English",
    availability: "Daily 10:00 AM – 7:00 PM",
  },
  {
    id: "areeba-khan",
    name: "Areeba Khan",
    role: "Skincare & Facial Specialist",
    years: "7 years",
    img: walimaBride,
    bio: "Areeba designs bridal skin-prep plans that start six weeks before the wedding. She works with gold, diamond and clean-up facials, and adjusts every treatment after a proper skin analysis rather than a fixed menu.",
    specialties: ["Bridal skin preparation", "Diamond microdermabrasion", "Acne clean-ups", "Pigmentation care"],
    certifications: ["Certified Aesthetician", "Advanced Facial Therapy Diploma"],
    languages: "Urdu, English",
    availability: "Daily 10:00 AM – 6:00 PM",
  },
  {
    id: "mahnoor-fatima",
    name: "Mahnoor Fatima",
    role: "Party & Event Makeup Artist",
    years: "5 years",
    img: partyMakeup,
    bio: "Mahnoor is our fastest party artist — a full event look in about ninety minutes without cutting corners on skin prep. She specialises in soft glam and colour-matched eyes for mehndi and reception guests.",
    specialties: ["Party & reception glam", "Soft glam", "Lash application", "Colour-matched eye looks"],
    certifications: ["Professional Makeup Artistry Diploma"],
    languages: "Urdu, English",
    availability: "Daily, same-week bookings usually available",
  },
];
