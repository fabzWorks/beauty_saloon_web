import { MessageCircle, Phone } from "lucide-react";
import { cn } from "@/shared/lib/utils";
import { SALON, waLink } from "@/features/salon/model/config";

export function WhatsAppButton({
  message,
  className,
  label = "Book via WhatsApp",
}: {
  message?: string;
  className?: string;
  label?: string;
}) {
  return (
    <a
      href={waLink(message)}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        "inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-whatsapp px-6 py-3 text-sm font-medium text-whatsapp-foreground shadow-soft transition-transform hover:scale-[1.03]",
        className,
      )}
    >
      <MessageCircle className="size-4" aria-hidden />
      {label}
    </a>
  );
}

export function CallButton({ className, label }: { className?: string; label?: string }) {
  return (
    <a
      href={SALON.phonePrimaryHref}
      className={cn(
        "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-primary bg-background px-6 py-3 text-sm font-medium text-secondary-foreground transition-colors hover:bg-accent",
        className,
      )}
    >
      <Phone className="size-4" aria-hidden />
      {label ?? SALON.phonePrimary}
    </a>
  );
}
