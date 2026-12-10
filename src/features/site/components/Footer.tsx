import { Link } from "@tanstack/react-router";
import { Clock, Instagram, Facebook, Mail, MapPin, Phone } from "lucide-react";
import logo from "@/assets/logo.png";
import { SALON } from "@/features/salon/model/config";

export function Footer() {
  return (
    <footer className="mt-24 border-t border-border bg-accent/50 pb-28 md:pb-12">
      <div className="mx-auto grid gap-10 page-shell py-14 md:grid-cols-3">
        <div>
          <img src={logo} alt="Lush Beauty Salon logo" loading="lazy" width={200} height={100} className="h-12 w-auto" />
          <p className="mt-4 max-w-xs text-sm text-muted-foreground">
            Rawalpindi's premier bridal &amp; party makeup destination, serving Commercial Market and
            Satellite Town since 2010.
          </p>
          <div className="mt-4 flex gap-3">
            <a href={SALON.social.instagram} aria-label="Instagram" target="_blank" rel="noopener noreferrer" className="inline-flex size-10 items-center justify-center rounded-full border border-border">
              <Instagram className="size-4" />
            </a>
            <a href={SALON.social.facebook} aria-label="Facebook" target="_blank" rel="noopener noreferrer" className="inline-flex size-10 items-center justify-center rounded-full border border-border">
              <Facebook className="size-4" />
            </a>
          </div>
        </div>

        <div>
          <h3 className="text-lg">Explore</h3>
          <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
            <li><Link to="/services" className="hover:text-foreground">Services &amp; Pricing</Link></li>
            <li><Link to="/portfolio" className="hover:text-foreground">Portfolio</Link></li>
            <li><Link to="/about" className="hover:text-foreground">About Hira Azhar</Link></li>
            <li><Link to="/contact" className="hover:text-foreground">Contact &amp; Location</Link></li>
            <li><Link to="/privacy" className="hover:text-foreground">Privacy Policy</Link></li>
            <li><Link to="/auth" className="hover:text-foreground">Staff Login</Link></li>

          </ul>
        </div>

        <div>
          <h3 className="text-lg">Visit Us</h3>
          <ul className="mt-4 space-y-3 text-sm text-muted-foreground">
            <li className="flex gap-2"><MapPin className="mt-0.5 size-4 shrink-0 text-primary" />{SALON.address}</li>
            <li className="flex gap-2"><Phone className="mt-0.5 size-4 shrink-0 text-primary" />
              <span>
                <a href={SALON.phonePrimaryHref} className="hover:text-foreground">{SALON.phonePrimary}</a>
                {" · "}
                <a href={SALON.phoneSecondaryHref} className="hover:text-foreground">{SALON.phoneSecondary}</a>
              </span>
            </li>
            <li className="flex gap-2"><Mail className="mt-0.5 size-4 shrink-0 text-primary" />{SALON.email}</li>
            <li className="flex gap-2"><Clock className="mt-0.5 size-4 shrink-0 text-primary" />{SALON.hours}</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-border py-5 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} Lush Beauty Salon – Commercial Market Branch, Rawalpindi.
      </div>
    </footer>
  );
}
