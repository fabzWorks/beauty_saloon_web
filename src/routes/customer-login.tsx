import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, LogIn, UserRound } from "lucide-react";
import { supabase } from "@/infrastructure/supabase/client";
import { SalonLoader } from "@/shared/components/SalonLoader";

export const Route = createFileRoute("/customer-login")({
  validateSearch: (search: Record<string, unknown>) =>
    search["mode"] === "signup"
      ? { mode: "signup" as const }
      : search["mode"] === "signin"
        ? { mode: "signin" as const }
        : {},
  head: () => ({
    meta: [
      { title: "Customer Login | Lush Beauty Salon" },
      {
        name: "description",
        content: "Sign in or create your Lush Beauty Salon customer account.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: CustomerLoginPage,
});

function CustomerLoginPage() {
  const navigate = useNavigate();
  const { mode: initialMode } = Route.useSearch();
  const [mode, setMode] = useState<"signin" | "signup">(initialMode ?? "signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    setIsError(false);

    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        await navigate({ to: "/my-bookings" });
      } else {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/customer-login`,
            data: { full_name: name.trim(), account_type: "customer" },
          },
        });
        if (error) throw error;
        setMessage("Account created. Check your email if confirmation is required, then sign in.");
        setMode("signin");
      }
    } catch (error) {
      setIsError(true);
      setMessage(
        error instanceof Error
          ? error.message
          : "We couldn't complete that request. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mx-auto flex min-h-[65vh] max-w-md flex-col justify-center px-4 py-16">
      <Link
        to="/"
        className="mb-6 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden /> Back to the salon
      </Link>
      <div className="rounded-2xl border border-border bg-card p-6 shadow-sm md:p-8">
        <div className="mb-5 grid size-12 place-items-center rounded-full bg-primary/10 text-primary">
          <UserRound className="size-6" aria-hidden />
        </div>
        <p className="font-script text-3xl text-primary">Welcome to Lush</p>
        <h1 className="mt-1 text-2xl font-medium">
          {mode === "signin" ? "Customer sign in" : "Create your account"}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Sign in to your customer account or create one to get started.
        </p>

        <form onSubmit={submit} className="mt-6 space-y-4">
          {mode === "signup" && (
            <div>
              <label htmlFor="customer-name" className="text-sm font-medium">
                Full name
              </label>
              <input
                id="customer-name"
                autoComplete="name"
                required
                value={name}
                onChange={(event) => setName(event.target.value)}
                className="mt-1 min-h-11 w-full rounded-xl border border-border bg-background px-4 text-sm"
              />
            </div>
          )}
          <div>
            <label htmlFor="customer-email" className="text-sm font-medium">
              Email
            </label>
            <input
              id="customer-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="mt-1 min-h-11 w-full rounded-xl border border-border bg-background px-4 text-sm"
            />
          </div>
          <div>
            <label htmlFor="customer-password" className="text-sm font-medium">
              Password
            </label>
            <input
              id="customer-password"
              type="password"
              autoComplete={mode === "signin" ? "current-password" : "new-password"}
              minLength={6}
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="mt-1 min-h-11 w-full rounded-xl border border-border bg-background px-4 text-sm"
            />
            {mode === "signup" && (
              <p className="mt-1 text-xs text-muted-foreground">Use at least 6 characters.</p>
            )}
          </div>
          {message && (
            <p
              role={isError ? "alert" : "status"}
              className={`text-sm ${isError ? "text-destructive" : "text-muted-foreground"}`}
            >
              {message}
            </p>
          )}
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

        <button
          type="button"
          onClick={() => {
            setMode(mode === "signin" ? "signup" : "signin");
            setMessage(null);
            setIsError(false);
          }}
          className="mt-4 w-full text-sm text-muted-foreground underline-offset-4 hover:text-primary hover:underline"
        >
          {mode === "signin"
            ? "New to Lush? Create a customer account"
            : "Already have an account? Sign in"}
        </button>
      </div>
    </section>
  );
}
