import { createFileRoute } from "@tanstack/react-router";
import { SALON } from "@/features/salon/model/config";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy | Lush Beauty Salon Rawalpindi" },
      {
        name: "description",
        content:
          "How Lush Beauty Salon, Commercial Market Rawalpindi collects and uses the details you share when booking an appointment.",
      },
      { property: "og:title", content: "Privacy Policy – Lush Beauty Salon" },
      { property: "og:description", content: "Our simple privacy commitment for salon bookings and enquiries." },
      { property: "og:url", content: "/privacy" },
      { property: "og:type", content: "website" },
    ],
    links: [{ rel: "canonical", href: "/privacy" }],
  }),
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <section className="mx-auto max-w-3xl px-4 py-14">
      <h1 className="text-4xl">Privacy Policy</h1>
      <div className="mt-6 space-y-5 text-sm text-muted-foreground">
        <p>
          Lush Beauty Salon – Commercial Market Branch respects your privacy. This page explains what
          happens to the information you share with us.
        </p>
        <div>
          <h2 className="text-xl text-foreground">What we collect</h2>
          <p className="mt-2">
            Only the details you type into our booking form — your name, phone number, preferred
            service and date, and any message you add. The form opens WhatsApp with that message
            pre-filled; nothing is stored on this website.
          </p>
        </div>
        <div>
          <h2 className="text-xl text-foreground">How we use it</h2>
          <p className="mt-2">
            Solely to confirm your appointment, discuss your look and send booking reminders. We do
            not sell or share your details with third parties.
          </p>
        </div>
        <div>
          <h2 className="text-xl text-foreground">Photographs</h2>
          <p className="mt-2">
            We only publish client photos on our website or social media with your explicit
            permission. Ask us any time to remove an image.
          </p>
        </div>
        <div>
          <h2 className="text-xl text-foreground">Contact</h2>
          <p className="mt-2">
            Questions? Call {SALON.phonePrimary} or email {SALON.email}.
          </p>
        </div>
      </div>
    </section>
  );
}
