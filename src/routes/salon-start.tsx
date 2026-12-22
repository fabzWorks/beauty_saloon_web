import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowRight, Building2 } from "lucide-react";
import { signInWithApi, signUpWithApi } from "@/infrastructure/api/auth";
import { createSalonWorkspace, fetchMySalons } from "@/features/salon/api/tenants";
import { setActiveTenantSlug } from "@/infrastructure/api/client";
import { supabase } from "@/infrastructure/supabase/client";
import { SalonLoader } from "@/shared/components/SalonLoader";

export const Route = createFileRoute("/salon-start")({
  head: () => ({
    meta: [
      { title: "Start Your Salon Workspace | Beauty Salon SaaS" },
      { name: "description", content: "Create a salon workspace and start a 14-day trial." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: SalonStartPage,
});

function slugify(value: string) {
  return value.toLowerCase().trim().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48);
}

function SalonStartPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signup" | "signin">("signup");
  const [ownerName, setOwnerName] = useState("");
  const [salonName, setSalonName] = useState("");
  const [slug, setSlug] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function finishWorkspace() {
    const existing = await fetchMySalons();
    const match = existing.find((item) => item.tenant.slug === slug);
    if (match) {
      setActiveTenantSlug(match.tenant.slug);
      await navigate({ to: "/admin" });
      return;
    }
    const result = await createSalonWorkspace({ name: salonName.trim(), slug: slugify(slug || salonName) });
    setActiveTenantSlug(result.data.slug);
    await navigate({ to: "/admin" });
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      if (mode === "signup") {
        await signUpWithApi({
          email: email.trim().toLowerCase(),
          password,
          name: ownerName.trim(),
          fullName: ownerName.trim(),
          accountType: "salon_owner",
          redirectTo: `${window.location.origin}/salon-start`,
        });
      } else {
        await signInWithApi(email.trim().toLowerCase(), password);
      }
      const { data } = await supabase.auth.getSession();
      if (!data.session) {
        setMode("signin");
        setMessage("Email confirm karein, phir isi form se sign in karke workspace setup complete karein.");
        return;
      }
      await finishWorkspace();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Workspace setup nahi ho saka. Dobara try karein.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mx-auto flex min-h-[72vh] max-w-xl items-center px-4 py-16">
      <div className="w-full rounded-3xl border border-border bg-card p-6 shadow-lift sm:p-9">
        <div className="mb-6 inline-flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <Building2 className="size-6" aria-hidden />
        </div>
        <p className="font-script text-3xl text-primary">Salon Workspace</p>
        <h1 className="mt-2 text-2xl font-semibold">{mode === "signup" ? "Start your salon’s 14-day trial" : "Finish your salon setup"}</h1>
        <p className="mt-2 text-sm text-muted-foreground">Apna account aur salon workspace banayein. Har salon ka data aur admin access alag rehta hai.</p>
        <form onSubmit={(event) => void submit(event)} className="mt-7 space-y-4">
          {mode === "signup" && (
            <>
              <label className="block text-sm font-medium">Owner name
                <input required value={ownerName} onChange={(event) => setOwnerName(event.target.value)} className="mt-1 min-h-11 w-full rounded-xl border border-border bg-background px-4" autoComplete="name" />
              </label>
              <label className="block text-sm font-medium">Salon name
                <input required minLength={2} value={salonName} onChange={(event) => { setSalonName(event.target.value); if (!slug) setSlug(slugify(event.target.value)); }} className="mt-1 min-h-11 w-full rounded-xl border border-border bg-background px-4" />
              </label>
              <label className="block text-sm font-medium">Salon URL slug
                <input required minLength={3} maxLength={48} pattern="[a-z0-9]+(-[a-z0-9]+)*" value={slug} onChange={(event) => setSlug(slugify(event.target.value))} className="mt-1 min-h-11 w-full rounded-xl border border-border bg-background px-4" />
                <span className="mt-1 block text-xs text-muted-foreground">Lowercase letters, numbers aur hyphens; for example `rose-studio`.</span>
              </label>
            </>
          )}
          <label className="block text-sm font-medium">Email
            <input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} className="mt-1 min-h-11 w-full rounded-xl border border-border bg-background px-4" autoComplete="email" />
          </label>
          <label className="block text-sm font-medium">Password
            <input required minLength={6} type="password" value={password} onChange={(event) => setPassword(event.target.value)} className="mt-1 min-h-11 w-full rounded-xl border border-border bg-background px-4" autoComplete={mode === "signup" ? "new-password" : "current-password"} />
          </label>
          {message && <p role="status" className="rounded-xl bg-accent p-3 text-sm">{message}</p>}
          <button disabled={busy} className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-5 font-medium text-primary-foreground disabled:opacity-60">
            {busy ? <SalonLoader variant="inline" message="Setting up" className="size-4" /> : <><span>{mode === "signup" ? "Create workspace" : "Sign in and continue"}</span><ArrowRight className="size-4" aria-hidden /></>}
          </button>
        </form>
        <button type="button" onClick={() => { setMode(mode === "signup" ? "signin" : "signup"); setMessage(""); }} className="mt-5 w-full text-center text-sm text-muted-foreground hover:text-primary">
          {mode === "signup" ? "Already have an account? Sign in" : "New to the platform? Create a salon workspace"}
        </button>
        <Link to="/" className="mt-5 block text-center text-xs text-muted-foreground hover:text-primary">Back to salon website</Link>
      </div>
    </section>
  );
}
