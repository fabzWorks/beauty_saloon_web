import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Menu, X, MessageCircle } from "lucide-react";
import logo from "@/assets/logo.png";
import { SALON, waLink } from "@/features/salon/model/config";
import { ThemeToggle } from "@/features/site/components/ThemeToggle";
import { useSalonBranding } from "@/features/salon/model/useSalonBranding";

const NAV = [
  { to: "/", label: "Home" },
  { to: "/services", label: "Services" },
  { to: "/favorites", label: "Favorites" },
  { to: "/portfolio", label: "Portfolio" },
  { to: "/tour", label: "360° Tour" },
  { to: "/booking", label: "Booking" },
  { to: "/about", label: "About" },
  { to: "/contact", label: "Contact" },
] as const;

export function Header() {
  const [open, setOpen] = useState(false);
  const { salonName, logoUrl } = useSalonBranding();

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur">
      <div className="mx-auto flex items-center justify-between page-shell py-3">
        <Link to="/" className="flex items-center gap-2" onClick={() => setOpen(false)}>
          <img
            src={logoUrl || logo}
            alt={`${salonName} logo`}
            width={180}
            height={90}
            className="h-11 max-w-36 object-contain"
          />
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {NAV.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="group relative rounded-full px-3 py-2 text-sm text-muted-foreground transition-all duration-300 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
              activeProps={{ className: "text-foreground font-medium" }}
              activeOptions={{ exact: item.to === "/" }}
            >
              <span className="relative z-10">{item.label}</span>
              <span
                aria-hidden
                className="pointer-events-none absolute inset-0 scale-90 rounded-full bg-primary/10 opacity-0 transition-all duration-300 group-hover:scale-100 group-hover:opacity-100 group-[.font-medium]:scale-100 group-[.font-medium]:opacity-100"
              />
              <span
                aria-hidden
                className="pointer-events-none absolute bottom-1 left-1/2 h-px w-0 -translate-x-1/2 bg-gradient-to-r from-transparent via-primary to-transparent transition-all duration-300 group-hover:w-2/3 group-[.font-medium]:w-2/3"
              />
            </Link>
          ))}
          <Link
            to="/my-bookings"
            className="ml-1 rounded-full px-3 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            My bookings
          </Link>
          <Link
            to="/profile"
            className="rounded-full px-3 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            Profile
          </Link>
          <a
            href={waLink()}
            target="_blank"
            rel="noopener noreferrer"
            className="ml-2 inline-flex min-h-11 items-center gap-2 rounded-full bg-whatsapp px-5 text-sm font-medium text-whatsapp-foreground shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg hover:brightness-110 active:translate-y-0"
          >
            <MessageCircle
              className="size-4 transition-transform duration-300 group-hover:rotate-6"
              aria-hidden
            />
            Book
          </a>
          <ThemeToggle />
        </nav>

        <div className="flex items-center gap-2 md:hidden">
          <ThemeToggle />
          <button
            type="button"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((v) => !v)}
            className="inline-flex size-11 items-center justify-center rounded-full border border-border md:hidden"
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      {open && (
        <nav className="border-t border-border bg-card px-4 py-3 md:hidden">
          {NAV.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setOpen(false)}
              className="block rounded-lg border-b border-border/60 px-3 py-3 text-sm text-foreground transition-colors duration-200 last:border-0 hover:bg-primary/10 hover:text-primary"
            >
              {item.label}
            </Link>
          ))}
          <Link
            to="/my-bookings"
            onClick={() => setOpen(false)}
            className="block rounded-lg border-b border-border/60 px-3 py-3 text-sm text-foreground transition-colors duration-200 hover:bg-primary/10 hover:text-primary"
          >
            My bookings
          </Link>
          <Link
            to="/profile"
            onClick={() => setOpen(false)}
            className="block rounded-lg px-3 py-3 text-sm text-foreground transition-colors duration-200 hover:bg-primary/10 hover:text-primary"
          >
            Profile
          </Link>
        </nav>
      )}
    </header>
  );
}
