import { MessageCircle, Phone } from "lucide-react";
import { SALON, waLink } from "@/features/salon/model/config";

export function StickyCTA() {
  return (
    <div className="fixed inset-x-0 bottom-0 z-50 border-t border-border bg-card/95 p-3 backdrop-blur md:inset-x-auto md:right-6 md:bottom-6 md:rounded-full md:border md:p-2 md:shadow-lift">
      <div className="mx-auto flex max-w-md items-center gap-2 md:max-w-none">
        <a
          href={waLink()}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full bg-whatsapp px-5 text-sm font-medium text-whatsapp-foreground md:flex-none"
        >
          <MessageCircle className="size-4" aria-hidden />
          Book Now
        </a>
        <a
          href={SALON.phonePrimaryHref}
          className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full border border-primary px-5 text-sm font-medium text-secondary-foreground md:flex-none"
        >
          <Phone className="size-4" aria-hidden />
          Call
        </a>
      </div>
    </div>
  );
}
