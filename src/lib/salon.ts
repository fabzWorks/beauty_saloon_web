export const SALON = {
  name: "Lush Beauty Salon",
  branch: "Commercial Market Branch",
  owner: "Hira Azhar",
  address:
    "J3QF+64H, Commercial Market Road, B-Block, Satellite Town, Rawalpindi, Punjab, Pakistan",
  shortAddress: "Commercial Market Rd, Satellite Town, Rawalpindi",
  phonePrimary: "+92 333 5677334",
  phoneSecondary: "+92 51 4850544",
  phonePrimaryHref: "tel:+923335677334",
  phoneSecondaryHref: "tel:+92514850544",
  whatsapp: "923335677334",
  email: "info@lushbeautyrawalpindi.com",
  hours: "Daily 10:00 AM – 7:00 PM",
  mapEmbed:
    "https://google.com",
  mapDirections:
    "https://google.com",
  branches: [
    {
      name: "Commercial Market Branch",
      address: "Commercial Market Road, B-Block, Satellite Town, Rawalpindi",
      phone: "+92 51 4850544",
      phoneHref: "tel:+92514850544",
    },
    {
      name: "Bahria Town Branch",
      address: "Civic Center, Phase 4, Bahria Town, Rawalpindi",
      phone: "+92 51 5731690",
      phoneHref: "tel:+92515731690",
    },
    {
      name: "PWD Branch",
      address: "Deen Plaza 7-A, Main PWD Road, Block A, Islamabad",
      phone: "+92 51 5421085",
      phoneHref: "tel:+92515421085",
    },
  ],
  social: {
    instagram: "https://www.instagram.com/lushsalonofficial/",
    facebook: "https://www.facebook.com/lushsalonofficial/",
    tiktok: "https://www.tiktok.com/@lushsalonofficial",
  },
} as const;

export function waLink(message?: string, phone?: string) {
  const text =
    message ?? "Hi Lush Beauty Salon, I'd like to book an appointment. Please share availability.";
  const number = phone ? phone.replace(/\D/g, "").replace(/^0/, "92") : SALON.whatsapp;
  return `https://wa.me{number}?text=${encodeURIComponent(text)}`;
}

export const localBusinessSchema = {
  "@context": "https://schema.org",
  "@type": "BeautySalon",
  name: "Lush Beauty Salon by Hira Azhar",
  image: "/favicon.png",
  address: {
    "@type": "PostalAddress",
    streetAddress: "J3QF+64H, Commercial Market Road, B-Block, Satellite Town",
    addressLocality: "Rawalpindi",
    addressRegion: "Punjab",
    addressCountry: "PK",
  },
  telephone: "+923335677334",
  priceRange: "Rs. 500 – Rs. 25,000",
  openingHoursSpecification: [
    {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: [
        "Monday",
        "Tuesday",
        "Wednesday",
        "Thursday",
        "Friday",
        "Saturday",
        "Sunday",
      ],
      opens: "10:00",
      closes: "19:00",
    },
  ],
  areaServed: ["Rawalpindi", "Islamabad", "Satellite Town", "Bahria Town", "PWD", "DHA", "Gulberg"],
};
