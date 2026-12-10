import { Link } from "@tanstack/react-router";
import { Users, Sparkles, HeartHandshake } from "lucide-react";
import teamWorking from "@/assets/team-working.jpg";
import { Reveal } from "@/features/site/components/Reveal";

const points = [
  { icon: Users, title: "8 trained artists", text: "Bridal, hair, skin and nails specialists on one floor." },
  { icon: Sparkles, title: "Team bridal packages", text: "Multiple artists work together so your family is ready on time." },
  { icon: HeartHandshake, title: "Female-only staff", text: "A private, comfortable space for every client." },
];

export function TeamSection() {
  return (
    <section className="mx-auto page-shell py-16">
      <Reveal>
        <div className="grid items-center gap-10 md:grid-cols-2">
          <img
            src={teamWorking}
            alt="Lush Beauty Salon team of makeup artists and hair stylists working with clients in Rawalpindi"
            width={1600}
            height={900}
            loading="lazy"
            className="rounded-2xl shadow-soft"
          />
          <div>
            <p className="font-script text-3xl text-primary">Our People</p>
            <h2 className="mt-2 text-3xl">The Team Behind Every Look</h2>
            <p className="mt-4 text-muted-foreground">
              On bridal days our artists work as one group — makeup, hairstyling, draping and
              finishing touches running side by side so nobody waits.
            </p>
            <ul className="mt-6 space-y-4">
              {points.map((p) => (
                <li key={p.title} className="flex gap-3">
                  <p.icon className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
                  <span>
                    <span className="block text-sm font-medium">{p.title}</span>
                    <span className="block text-sm text-muted-foreground">{p.text}</span>
                  </span>
                </li>
              ))}
            </ul>
            <Link
              to="/about"
              className="mt-7 inline-flex min-h-11 items-center rounded-full border border-primary px-6 text-sm font-medium"
            >
              Meet the artists
            </Link>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
