import { useState } from "react";
import { useRouterState } from "@tanstack/react-router";
import { MessageCircle, Sparkles } from "lucide-react";
import { BookingAssistantChat } from "./BookingAssistantChat";

export function BookingAssistantWidget() {
  const [open, setOpen] = useState(false);
  const pathname = useRouterState({ select: (state) => state.location.pathname });

  if (pathname === "/booking-assistant") return null;

  return (
    <div className="fixed bottom-20 right-4 z-[60] flex flex-col items-end gap-3 md:bottom-24 md:right-6">
      {open && (
        <section
          aria-label="Lush booking assistant"
          className="h-[min(76vh,680px)] w-[min(94vw,420px)] overflow-hidden rounded-3xl border border-[#E5E8E1] bg-white shadow-[0_24px_70px_rgba(38,56,46,0.22)]"
        >
          <BookingAssistantChat variant="panel" onClose={() => setOpen(false)} />
        </section>
      )}
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-label={open ? "Close booking assistant" : "Open booking assistant"}
        className="inline-flex min-h-12 items-center gap-2 rounded-full bg-[#29483D] px-5 text-sm font-semibold text-white shadow-lg transition hover:bg-[#203A31] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8FA38F] focus-visible:ring-offset-2"
      >
        {open ? <MessageCircle className="size-4" /> : <Sparkles className="size-4" />}
        <span>{open ? "Booking assistant" : "Chat to book"}</span>
      </button>
    </div>
  );
}
