import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Award, BadgeCheck, Clock, Languages, Sparkles } from "lucide-react";
import salonInterior from "@/assets/salon-interior.jpg";
import { Reveal } from "@/features/site/components/Reveal";
import { WhatsAppButton } from "@/features/site/components/WhatsAppButton";
import { TEAM, type TeamMember } from "@/features/salon/model/team";
import { useSalonBranding } from "@/features/salon/model/useSalonBranding";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About Hira Azhar | Lush Beauty Salon Rawalpindi" },
      {
        name: "description",
        content:
          "Meet Hira Azhar and the Lush Beauty Salon team — 15+ years of bridal artistry in Commercial Market, Satellite Town, Rawalpindi.",
      },
      { property: "og:title", content: "About Lush Beauty Salon by Hira Azhar" },
      { property: "og:description", content: "Our story, our team and our Commercial Market salon in Rawalpindi." },
      { property: "og:url", content: "/about" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "/about" }],
  }),
  component: AboutPage,
});

const credentials = [
  { icon: BadgeCheck, text: "Certified by Depilex Beauty Academy" },
  { icon: Award, text: "Best Bridal Makeup Rawalpindi 2024" },
  { icon: Sparkles, text: "Featured in Pakistan Bridal Week showcase" },
];

function AboutPage() {
  const { salonName } = useSalonBranding();
  const [active, setActive] = useState<TeamMember | null>(null);

  return (
    <>
      <section className="bg-blush py-14">
        <div className="mx-auto max-w-3xl px-4 text-center">
          <p className="font-script text-3xl text-primary">Our Story</p>
          <h1 className="mt-2 text-4xl">Beauty by Hira Azhar</h1>
          <p className="mt-5 text-muted-foreground">
            At {salonName}, we believe every woman deserves to feel confident and beautiful.
            Founded by Hira Azhar, a certified makeup artist with over 15 years of experience, we
            specialise in creating stunning bridal looks that last all day and night. Our team of
            professional stylists uses only premium international products to ensure you look and
            feel your absolute best.
          </p>
        </div>
      </section>

      <section id="team" className="mx-auto page-shell py-14">
        <Reveal>
          <h2 className="text-center text-3xl">Meet the Team</h2>
          <p className="mx-auto mt-3 max-w-xl text-center text-sm text-muted-foreground">
            Tap any artist to see her full profile, specialities and availability.
          </p>
        </Reveal>
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {TEAM.map((m, i) => (
            <Reveal key={m.id} delay={i * 80}>
              <button
                type="button"
                onClick={() => setActive(m)}
                className="group w-full overflow-hidden rounded-2xl border border-border bg-card text-left transition-shadow hover:shadow-lift"
                aria-label={`View profile of ${m.name}`}
              >
                <img
                  src={m.img}
                  alt={`${m.name}, ${m.role} at ${salonName}`}
                  loading="lazy"
                  width={900}
                  height={1100}
                  className="h-64 w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="p-5">
                  <h3 className="text-xl">{m.name}</h3>
                  <p className="text-sm text-primary">{m.role}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{m.years} experience</p>
                  <span className="mt-3 inline-block text-sm font-medium underline underline-offset-4">
                    View details
                  </span>
                </div>
              </button>
            </Reveal>
          ))}
        </div>
      </section>

      <Dialog open={!!active} onOpenChange={(o) => !o && setActive(null)}>
        <DialogContent className="max-h-[88vh] overflow-y-auto sm:max-w-2xl">
          {active && (
            <>
              <img
                src={active.img}
                alt={`${active.name} — ${active.role}`}
                className="h-56 w-full rounded-xl object-cover"
              />
              <DialogHeader className="text-left">
                <DialogTitle className="text-2xl">{active.name}</DialogTitle>
                <DialogDescription className="text-primary">
                  {active.role} · {active.years} experience
                </DialogDescription>
              </DialogHeader>
              <p className="text-sm text-muted-foreground">{active.bio}</p>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <h4 className="text-sm font-medium">Specialities</h4>
                  <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
                    {active.specialties.map((s) => (
                      <li key={s} className="flex gap-2">
                        <Sparkles className="mt-0.5 size-3.5 shrink-0 text-gold" aria-hidden />
                        {s}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h4 className="text-sm font-medium">Training & awards</h4>
                  <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
                    {active.certifications.map((c) => (
                      <li key={c} className="flex gap-2">
                        <BadgeCheck className="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden />
                        {c}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="flex flex-wrap gap-4 rounded-xl bg-accent/60 p-4 text-sm">
                <span className="inline-flex items-center gap-2">
                  <Languages className="size-4 text-primary" aria-hidden />
                  {active.languages}
                </span>
                <span className="inline-flex items-center gap-2">
                  <Clock className="size-4 text-primary" aria-hidden />
                  {active.availability}
                </span>
              </div>

              <WhatsAppButton
                label={`Book with ${active.name.split(" ")[0]}`}
                message={`Hi ${salonName}, I'd like to book an appointment with ${active.name} (${active.role}). Please share availability.`}
              />
            </>
          )}
        </DialogContent>
      </Dialog>

      <section className="bg-accent/60 py-14">
        <div className="mx-auto max-w-4xl px-4">
          <h2 className="text-center text-3xl">Certifications &amp; Awards</h2>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {credentials.map((c) => (
              <div key={c.text} className="rounded-2xl bg-card p-6 text-center shadow-soft">
                <c.icon className="mx-auto size-6 text-gold" aria-hidden />
                <p className="mt-3 text-sm">{c.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto grid items-center gap-8 page-shell py-14 md:grid-cols-2">
        <img src={salonInterior} alt={`Clean and modern interior of ${salonName}`} loading="lazy" width={1408} height={1008} className="rounded-2xl object-cover shadow-lift" />
        <div>
          <h2 className="text-3xl">Visit Us at Commercial Market</h2>
          <p className="mt-3 text-muted-foreground">
            Our Satellite Town branch is designed to feel calm and luxurious — sanitised tools for
            every client, private bridal rooms and professional lighting so your look is perfect on
            camera.
          </p>
          <WhatsAppButton className="mt-6" message="Hi, I'd like to visit the Commercial Market branch. What times are available?" label="Plan Your Visit" />
        </div>
      </section>
    </>
  );
}
