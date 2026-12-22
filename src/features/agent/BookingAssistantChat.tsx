import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowLeft, CheckCircle2, MessageCircle, RotateCcw, Send, Sparkles, X } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { useBookingAssistant } from "./BookingAssistantContext";
import { useSalonBranding } from "@/features/salon/model/useSalonBranding";

export function BookingAssistantChat({
  variant = "page",
  onClose,
}: {
  variant?: "page" | "panel";
  onClose?: () => void;
}) {
  const { messages, choices, busy, error, start, sendMessage } = useBookingAssistant();
  const { salonName } = useSalonBranding();
  const [draft, setDraft] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const isPanel = variant === "panel";

  useEffect(() => start(), [start]);
  useEffect(
    () => bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }),
    [messages, choices, busy],
  );

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = draft;
    setDraft("");
    void sendMessage(message);
  }

  return (
    <div
      className={
        isPanel
          ? "flex h-full min-h-0 flex-col bg-white text-[#243C32]"
          : "mx-auto flex min-h-[calc(100vh-3rem)] max-w-3xl flex-col overflow-hidden rounded-[28px] border border-[#E8E5DC] bg-white text-[#243C32] shadow-[0_24px_70px_rgba(38,56,46,0.10)] sm:min-h-[calc(100vh-5rem)]"
      }
    >
      <header className="flex shrink-0 items-center justify-between border-b border-[#EFEDE7] px-4 py-3 sm:px-6">
        {isPanel ? (
          <div className="flex items-center gap-2">
            <div className="flex size-9 items-center justify-center rounded-xl bg-[#EAF0E9] text-[#29483D]">
              <Sparkles className="size-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold">{salonName} Booking Assistant</h2>
              <p className="text-[11px] text-[#78857C]">Text booking · Live salon availability</p>
            </div>
          </div>
        ) : (
          <Link
            to="/booking"
            className="inline-flex items-center gap-2 text-sm font-medium text-[#68766D] transition hover:text-[#29483D]"
          >
            <ArrowLeft className="size-4" />
            <span className="hidden sm:inline">Back to booking</span>
          </Link>
        )}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => void sendMessage("restart")}
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-xs text-[#68766D] transition hover:bg-[#F4F5F1] disabled:opacity-50"
            title="Start over"
          >
            <RotateCcw className="size-4" />
            {!isPanel && <span>Start over</span>}
          </button>
          {isPanel && (
            <button
              type="button"
              onClick={onClose}
              className="flex size-9 items-center justify-center rounded-xl text-[#68766D] hover:bg-[#F4F5F1]"
              aria-label="Close assistant"
            >
              <X className="size-4" />
            </button>
          )}
        </div>
      </header>

      {!isPanel && (
        <div className="shrink-0 border-b border-[#F0EEE8] bg-[#FCFBF8] px-5 py-3 text-center text-xs text-[#7A857D]">
          Automated text assistant. It checks live services and appointment slots before placing a
          booking.
        </div>
      )}

      <section
        aria-label="Booking conversation"
        aria-live="polite"
        className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-5 sm:px-6"
      >
        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex ${message.from === "customer" ? "justify-end" : "justify-start"}`}
          >
            {message.from === "assistant" && (
              <div className="mr-2 mt-1 flex size-7 shrink-0 items-center justify-center rounded-lg bg-[#EAF0E9] text-[#29483D]">
                <MessageCircle className="size-3.5" />
              </div>
            )}
            <div
              className={`max-w-[88%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-sm leading-6 sm:max-w-[82%] ${message.from === "customer" ? "rounded-br-md bg-[#29483D] text-white" : "rounded-bl-md bg-[#F4F5F1] text-[#34463B]"}`}
            >
              {message.success && (
                <span className="mb-1 flex items-center gap-1.5 font-semibold text-emerald-700">
                  <CheckCircle2 className="size-4" />
                  Booking complete
                </span>
              )}
              {message.text}
            </div>
          </div>
        ))}

        {choices.length > 0 && (
          <div className="ml-9 flex flex-wrap gap-2">
            {choices.map((choice) => (
              <button
                key={choice.value}
                type="button"
                disabled={busy}
                onClick={() => void sendMessage(choice.value)}
                className="rounded-xl border border-[#DDE6DC] bg-white px-3 py-2 text-left text-xs transition hover:border-[#29483D] hover:bg-[#F6F8F4] disabled:opacity-50"
              >
                <span className="block font-medium text-[#29483D]">{choice.label}</span>
                {choice.detail && (
                  <span className="mt-0.5 block max-w-56 text-[11px] text-[#7B877E]">
                    {choice.detail}
                  </span>
                )}
              </button>
            ))}
          </div>
        )}

        {busy && <div className="ml-9 text-xs text-[#7B877E]">Checking salon details…</div>}
        {error && (
          <div
            role="alert"
            className="ml-9 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700"
          >
            {error}
            <p className="mt-1">Check that the backend is running and configured.</p>
          </div>
        )}
        <div ref={bottomRef} />
      </section>

      <form onSubmit={submit} className="shrink-0 border-t border-[#EFEDE7] bg-white p-3">
        <div className="flex items-end gap-2 rounded-2xl border border-[#E2E6DF] bg-[#FBFCFA] p-1.5 focus-within:border-[#97AA9B]">
          <textarea
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                event.currentTarget.form?.requestSubmit();
              }
            }}
            rows={1}
            maxLength={1000}
            placeholder="Type your message…"
            aria-label="Type your booking message"
            className="max-h-24 min-h-9 flex-1 resize-y bg-transparent px-2 py-2 text-sm text-[#243C32] outline-none placeholder:text-[#9AA39C]"
          />
          <button
            type="submit"
            disabled={busy || !draft.trim()}
            className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#29483D] text-white transition hover:bg-[#203A31] disabled:cursor-not-allowed disabled:opacity-45"
            aria-label="Send message"
          >
            <Send className="size-4" />
          </button>
        </div>
        <p className="mt-1.5 text-center text-[10px] text-[#969E97]">
          The booking is placed only after you confirm.
        </p>
      </form>
    </div>
  );
}
