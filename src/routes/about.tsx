import { createFileRoute } from "@tanstack/react-router";
import { Award, BadgeCheck, Sparkles, UserRound } from "lucide-react";
import salonInterior from "@/assets/salon-interior.jpg";
import { Reveal } from "@/features/site/components/Reveal";
import { WhatsAppButton } from "@/features/site/components/WhatsAppButton";
import { useSalonBranding } from "@/features/salon/model/useSalonBranding";
import { useBranchStaff } from "@/features/salon/model/useBranchStaff";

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
  const { staff, selectedBranch } = useBranchStaff();

  return (
    <>
      <section className="bg-blush py-14">
        <div className="mx-auto max-w-3xl px-4 text-center">
          <p className="font-script text-3xl text-primary">Our Story</p>
          <h1 className="mt-2 text-4xl">About {salonName}</h1>
          <p className="mt-5 text-muted-foreground">
            At {salonName}, we believe every woman deserves to feel confident and beautiful.
            Our team provides professional beauty services and personal care for every client.
          </p>
        </div>
      </section>

      <section id="team" className="mx-auto page-shell py-14">
        <Reveal>
          <h2 className="text-center text-3xl">{selectedBranch ? `Meet the ${selectedBranch.name} Team` : "Meet the Team"}</h2>
          <p className="mx-auto mt-3 max-w-xl text-center text-sm text-muted-foreground">
            These active team members are assigned to the selected branch.
          </p>
        </Reveal>
        {staff.length ? (
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {staff.map((member, index) => (
              <Reveal key={member.id} delay={index * 60}>
                <article className="h-full rounded-2xl border border-border bg-card p-5 shadow-soft">
                  <div className="flex size-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    {member.image_url ? <img src={member.image_url} alt={member.name} className="size-full rounded-xl object-cover" /> : <UserRound className="size-6" aria-hidden />}
                  </div>
                  <h3 className="mt-4 text-xl">{member.name}</h3>
                  <p className="text-sm text-primary">{member.title}</p>
                  {selectedBranch && <p className="mt-2 text-xs text-muted-foreground">{selectedBranch.name}</p>}
                </article>
              </Reveal>
            ))}
          </div>
        ) : (
          <p className="mx-auto mt-8 max-w-xl rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
            No active staff profiles have been assigned to {selectedBranch?.name ?? "this branch"} yet.
          </p>
        )}
      </section>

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
