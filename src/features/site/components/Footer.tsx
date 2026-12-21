import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import { Clock, Instagram, Facebook, Mail, MapPin, Navigation, Phone } from "lucide-react";
import logo from "@/assets/logo.png";
import { SALON } from "@/features/salon/model/config";
import { useSelectedBranch } from "@/features/salon/model/SelectedBranchProvider";
import {
  FALLBACK_PUBLIC_BRANCHES,
  fetchPublicBranches,
  PUBLIC_BRANCHES_QUERY_KEY,
} from "@/features/salon/api/public-branches";
import { getPublicSalonSettings } from "@/features/salon/api/public-settings.functions";

export function Footer() {
  const { selectedBranchId } = useSelectedBranch();
  const fetchSettings = useServerFn(getPublicSalonSettings);
  const branchesQuery = useQuery({
    queryKey: PUBLIC_BRANCHES_QUERY_KEY,
    queryFn: fetchPublicBranches,
    staleTime: 60_000,
  });
  const settingsQuery = useQuery({
    queryKey: ["public-salon-settings"],
    queryFn: () => fetchSettings({}),
    staleTime: 60_000,
  });
  const branches = branchesQuery.data ?? FALLBACK_PUBLIC_BRANCHES;
  const branch =
    branches.find((item) => item.id === selectedBranchId) ??
    branches[0] ??
    FALLBACK_PUBLIC_BRANCHES[0]!;
  const salonName = settingsQuery.data?.name ?? SALON.name;
  const instagram = settingsQuery.data?.social.instagram ?? SALON.social.instagram;
  const facebook = settingsQuery.data?.social.facebook ?? SALON.social.facebook;

  return (
    <footer className="mt-24 border-t border-border bg-accent/50 pb-28 md:pb-12">
      <div className="mx-auto grid gap-10 page-shell py-14 md:grid-cols-3">
        <div>
          <img
            src={logo}
            alt={`${salonName} logo`}
            loading="lazy"
            width={200}
            height={100}
            className="h-12 w-auto"
          />
          <h2 className="mt-3 text-lg font-medium">{salonName}</h2>
          <p className="mt-4 max-w-xs text-sm text-muted-foreground">
            Visit our {branch.name} location for bridal, party makeup, hair and skincare services.
          </p>
          <div className="mt-4 flex gap-3">
            <a
              href={instagram}
              aria-label="Instagram"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex size-10 items-center justify-center rounded-full border border-border"
            >
              <Instagram className="size-4" />
            </a>
            <a
              href={facebook}
              aria-label="Facebook"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex size-10 items-center justify-center rounded-full border border-border"
            >
              <Facebook className="size-4" />
            </a>
          </div>
        </div>

        <div>
          <h3 className="text-lg">Explore</h3>
          <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
            <li>
              <Link to="/services" className="hover:text-foreground">
                Services &amp; Pricing
              </Link>
            </li>
            <li>
              <Link to="/portfolio" className="hover:text-foreground">
                Portfolio
              </Link>
            </li>
            <li>
              <Link to="/about" className="hover:text-foreground">
                About Hira Azhar
              </Link>
            </li>
            <li>
              <Link to="/contact" className="hover:text-foreground">
                Contact &amp; Location
              </Link>
            </li>
            <li>
              <Link to="/privacy" className="hover:text-foreground">
                Privacy Policy
              </Link>
            </li>
            <li>
              <Link to="/auth" className="hover:text-foreground">
                Staff Login
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-lg">Visit Us · {branch.name}</h3>
          <ul className="mt-4 space-y-3 text-sm text-muted-foreground">
            <li className="flex gap-2">
              <MapPin className="mt-0.5 size-4 shrink-0 text-primary" />
              {branch.address}
            </li>
            <li>
              <a
                href={branch.mapDirections}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 font-medium text-primary hover:underline"
              >
                <Navigation className="size-4" />
                Branch map &amp; directions
              </a>
            </li>
            <li className="flex gap-2">
              <Phone className="mt-0.5 size-4 shrink-0 text-primary" />
              <span>
                <a href={branch.phoneHref} className="hover:text-foreground">
                  {branch.phone}
                </a>
              </span>
            </li>
            <li className="flex gap-2">
              <Mail className="mt-0.5 size-4 shrink-0 text-primary" />
              {branch.email}
            </li>
            <li className="flex gap-2">
              <Clock className="mt-0.5 size-4 shrink-0 text-primary" />
              {branch.hours}
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-border py-5 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} {salonName} – {branch.name}.
      </div>
    </footer>
  );
}
