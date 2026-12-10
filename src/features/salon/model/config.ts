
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
    "https://www.google.com/maps?q=J3QF%2B64H%20Commercial%20Market%20Road%2C%20Satellite%20Town%2C%20Rawalpindi&output=embed",

  mapDirections:
    "https://www.google.com/maps/dir/?api=1&destination=J3QF%2B64H+Commercial+Market+Road,+Satellite+Town,+Rawalpindi",

  branches: [
    {
      name: "Commercial Market Branch",
      address:
        "Commercial Market Road, B-Block, Satellite Town, Rawalpindi",
      phone: "+92 51 4850544",
      phoneHref: "tel:+92514850544",
      mapDirections:
        "https://www.google.com/maps/dir/?api=1&destination=Commercial+Market+Road%2C+B-Block%2C+Satellite+Town%2C+Rawalpindi",
    },
    {
      name: "Bahria Town Branch",
      address: "Civic Center, Phase 4, Bahria Town, Rawalpindi",
      phone: "+92 51 5731690",
      phoneHref: "tel:+92515731690",
      mapDirections:
        "https://www.google.com/maps/dir/?api=1&destination=Civic+Center%2C+Phase+4%2C+Bahria+Town%2C+Rawalpindi",
    },
    {
      name: "PWD Branch",
      address: "Deen Plaza 7-A, Main PWD Road, Block A, Islamabad",
      phone: "+92 51 5421085",
      phoneHref: "tel:+92515421085",
      mapDirections:
        "https://www.google.com/maps/dir/?api=1&destination=Deen+Plaza+7-A%2C+Main+PWD+Road%2C+Block+A%2C+Islamabad",
    },
  ],

  social: {
    instagram: "https://www.instagram.com/lushsalonofficial/",
    facebook: "https://facebook.com/lushbeautyrawalpindi",
    tiktok: "https://tiktok.com/@lushbeauty_rwp",
  },
} as const;

export function waLink(message?: string, phone?: string) {
  const text =
    message ??
    "Hi Lush Beauty Salon, I'd like to book an appointment. Please share availability.";

  const number = phone
    ? phone.replace(/\D/g, "").replace(/^0/, "92")
    : SALON.whatsapp;

  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}

export const localBusinessSchema = {
  "@context": "https://schema.org",
  "@type": "BeautySalon",
  name: "Lush Beauty Salon – Commercial Market Branch",
  image: "/favicon.png",

  address: {
    "@type": "PostalAddress",
    streetAddress:
      "J3QF+64H, Commercial Market Road, B-Block, Satellite Town",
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

  areaServed: [
    "Rawalpindi",
    "Islamabad",
    "Satellite Town",
    "Bahria Town",
    "DHA",
    "Gulberg",
    "PWD",
  ],
};
