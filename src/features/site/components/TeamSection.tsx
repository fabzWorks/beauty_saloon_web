import { Link } from "@tanstack/react-router";
import { Users } from "lucide-react";
import teamWorking from "@/assets/team-working.jpg";
import { Reveal } from "@/features/site/components/Reveal";
import { useBranchStaff } from "@/features/salon/model/useBranchStaff";

export function TeamSection() {
  const { staff, selectedBranch, salonName } = useBranchStaff();

  return (
    <section className="mx-auto page-shell py-16">
      <Reveal>
        <div className="grid items-center gap-10 md:grid-cols-2">
          <img
            src={teamWorking}
            alt={`Salon team of makeup artists and hair stylists at ${salonName}`}
            width={1600}
            height={900}
            loading="lazy"
            className="rounded-2xl shadow-soft"
          />
          <div>
            <p className="font-script text-3xl text-primary">Our People</p>
            <h2 className="mt-2 text-3xl">{selectedBranch ? `Team at ${selectedBranch.name}` : `The ${salonName} Team`}</h2>
            <p className="mt-4 text-muted-foreground">
              On bridal days our artists work as one group — makeup, hairstyling, draping and
              finishing touches running side by side so nobody waits.
            </p>
            <div className="mt-6 flex items-start gap-3">
              <Users className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
              <p className="text-sm text-muted-foreground">
                {staff.length
                  ? `${staff.length} active team member${staff.length === 1 ? "" : "s"} at ${selectedBranch?.name ?? salonName}.`
                  : `Staff profiles for ${selectedBranch?.name ?? "this branch"} will appear here when the salon adds them.`}
              </p>
            </div>
            {staff.length > 0 && (
              <div className="mt-6 grid gap-2 sm:grid-cols-2">
                {staff.map((member) => (
                  <div key={member.id} className="rounded-xl border border-border bg-card p-3">
                    <div className="flex items-center gap-2">
                      {member.image_url ? <img src={member.image_url} alt={member.name} className="size-9 rounded-full object-cover" /> : <Users className="size-5 text-primary" aria-hidden />}
                      <p className="text-sm font-medium">{member.name}</p>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">{member.title}</p>
                  </div>
                ))}
              </div>
            )}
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
