import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { LogIn } from "lucide-react";
import {signInWithApi, signUpWithApi} from "@/infrastructure/api/auth";
import { SalonLoader } from "@/shared/components/SalonLoader";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Staff Sign In | Lush Beauty Salon Rawalpindi" },
      {
        name: "description",
        content:
          "Sign in to the Lush Beauty Salon staff area to manage bookings and confirmations.",
      },
      { property: "og:title", content: "Staff Sign In | Lush Beauty Salon Rawalpindi" },
      {
        property: "og:description",
        content: "Salon team access for managing bookings at the Commercial Market branch.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      if (mode === "signin") {
        await signInWithApi(email, password);
        void navigate({ to: "/admin" });
      } else {
        await signUpWithApi({email, password, redirectTo: `${window.location.origin}/admin`});
        setMessage("Account created. If email confirmation is on, check your inbox, then sign in.");
        setMode("signin");
      }
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mx-auto flex max-w-md flex-col px-4 py-20">
      <div className="rounded-2xl border border-border bg-card p-6 md:p-8">
        <p className="font-script text-3xl text-primary">Salon Team</p>
        <h1 className="mt-1 text-2xl font-medium">
          {mode === "signin" ? "Sign in to admin" : "Create staff account"}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Manage bookings, statuses and WhatsApp confirmations in one place.
        </p>

        <form onSubmit={submit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="email" className="text-sm font-medium">
              Email
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 min-h-11 w-full rounded-xl border border-border bg-background px-4 text-sm"
            />
          </div>
          <div>
            <label htmlFor="password" className="text-sm font-medium">
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 min-h-11 w-full rounded-xl border border-border bg-background px-4 text-sm"
            />
          </div>
          {message && <p className="text-sm text-destructive">{message}</p>}
          <button
            type="submit"
            disabled={busy}
            className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-6 text-sm font-medium text-primary-foreground disabled:opacity-60"
          >
            {busy ? (
              <SalonLoader variant="inline" message="Signing in" className="size-4" />
            ) : (
              <LogIn className="size-4" aria-hidden />
            )}
            {mode === "signin" ? "Sign in" : "Create account"}
          </button>
        </form>

        <Link to="/salon-start" className="mt-4 block w-full text-center text-sm font-medium text-primary hover:underline">
          Start a salon workspace
        </Link>

        <Link to="/salon-start" className="mt-4 block w-full text-center text-sm font-medium text-primary hover:underline">
          Start a salon workspace
        </Link>

        <button
          type="button"
          onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
          className="mt-4 w-full text-sm text-muted-foreground underline-offset-4 hover:text-primary hover:underline"
        >
          {mode === "signin" ? "Need a staff account? Sign up" : "Already have an account? Sign in"}
        </button>
      </div>
    </section>
  );
}
