import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowLeft, CheckCircle2, MessageCircle, RotateCcw, Send, Sparkles } from "lucide-react";
import { supabase } from "@/infrastructure/supabase/client";

export const Route = createFileRoute("/booking-assistant")({
  head: () => ({
    meta: [
      { title: "Booking Assistant | Lush Beauty Salon" },
      {
        name: "description",
        content: "Book a Lush Beauty Salon appointment through a quick text chat.",
      },
    ],
  }),
  component: BookingAssistantPage,
});

type AgentState = {
  serviceId?: string;
  branchId?: string;
  bookingDate?: string;
  slot?: string;
  customerName?: string;
  phone?: string;
  plan?: "advance50" | "full" | "onplace";
  methodId?: "easypaisa" | "jazzcash" | "bank" | "cash";
  transactionId?: string;
  awaitingConfirmation?: boolean;
  reference?: string;
};

type Choice = { value: string; label: string; detail?: string };
type ChatMessage = { id: number; from: "assistant" | "customer"; text: string; success?: boolean };
const API_BASE_URL = (import.meta.env["VITE_API_BASE_URL"] || "http://localhost:4000").replace(
  /\/$/,
  "",
);

function BookingAssistantPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [choices, setChoices] = useState<Choice[]>([]);
  const [state, setState] = useState<AgentState>({});
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const startedRef = useRef(false);

  const sendMessage = useCallback(
    async (text: string, showCustomerMessage = true) => {
      const value = text.trim();
      if (!value || busy) return;
      setBusy(true);
      setError("");
      setChoices([]);
      if (showCustomerMessage) {
        setMessages((current) => [...current, { id: Date.now(), from: "customer", text: value }]);
      }

      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        const response = await fetch(`${API_BASE_URL}/api/agent/chat`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {}),
          },
          body: JSON.stringify({ message: value, state }),
        });
        const payload = (await response.json()) as {
          reply?: string;
          state?: AgentState;
          choices?: Choice[];
          booking?: { reference?: string };
          error?: string;
        };
        if (!response.ok)
          throw new Error(payload.error || "The booking assistant could not respond.");
        setState(payload.state ?? {});
        setChoices(payload.choices ?? []);
        setMessages((current) => [
          ...current,
          {
            id: Date.now() + 1,
            from: "assistant",
            text: payload.reply ?? "How can I help with your booking?",
            success: Boolean(payload.booking),
          },
        ]);
      } catch (requestError) {
        setError(
          requestError instanceof Error
            ? requestError.message
            : "Could not reach the booking assistant.",
        );
      } finally {
        setBusy(false);
      }
    },
    [busy, state],
  );

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    void sendMessage("Hello", false);
  }, [sendMessage]);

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
    <main className="min-h-screen bg-[#F8F7F3] px-4 py-6 text-[#243C32] sm:px-6 sm:py-10">
      <div className="mx-auto flex min-h-[calc(100vh-3rem)] max-w-3xl flex-col overflow-hidden rounded-[28px] border border-[#E8E5DC] bg-white shadow-[0_24px_70px_rgba(38,56,46,0.10)] sm:min-h-[calc(100vh-5rem)]">
        <header className="flex items-center justify-between border-b border-[#EFEDE7] px-5 py-4 sm:px-7">
          <Link
            to="/booking"
            className="inline-flex items-center gap-2 text-sm font-medium text-[#68766D] transition hover:text-[#29483D]"
          >
            <ArrowLeft className="size-4" />{" "}
            <span className="hidden sm:inline">Back to booking</span>
          </Link>
          <div className="flex items-center gap-3">
            <div className="flex size-11 items-center justify-center rounded-2xl bg-[#EAF0E9] text-[#29483D]">
              <Sparkles className="size-5" />
            </div>
            <div>
              <h1 className="text-sm font-semibold sm:text-base">Lush Booking Assistant</h1>
              <p className="mt-0.5 flex items-center gap-1.5 text-xs text-[#78857C]">
                <span className="size-1.5 rounded-full bg-emerald-500" />
                Text booking · Live salon availability
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void sendMessage("restart")}
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-[#68766D] transition hover:bg-[#F4F5F1] disabled:opacity-50"
            title="Start over"
          >
            <RotateCcw className="size-4" />
            <span className="hidden sm:inline">Start over</span>
          </button>
        </header>

        <div className="border-b border-[#F0EEE8] bg-[#FCFBF8] px-5 py-3 text-center text-xs text-[#7A857D]">
          Automated text assistant. It checks live services and appointment slots before placing a
          booking.
        </div>

        <section
          aria-label="Booking conversation"
          aria-live="polite"
          className="flex-1 space-y-5 overflow-y-auto px-4 py-6 sm:px-7 sm:py-8"
        >
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${message.from === "customer" ? "justify-end" : "justify-start"}`}
            >
              {message.from === "assistant" && (
                <div className="mr-2 mt-1 flex size-8 shrink-0 items-center justify-center rounded-xl bg-[#EAF0E9] text-[#29483D]">
                  <MessageCircle className="size-4" />
                </div>
              )}
              <div
                className={`max-w-[88%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-6 sm:max-w-[78%] ${message.from === "customer" ? "rounded-br-md bg-[#29483D] text-white" : "rounded-bl-md bg-[#F4F5F1] text-[#34463B]"}`}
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
            <div className="ml-10 flex max-w-xl flex-wrap gap-2">
              {choices.map((choice) => (
                <button
                  key={choice.value}
                  type="button"
                  disabled={busy}
                  onClick={() => void sendMessage(choice.value)}
                  className="rounded-xl border border-[#DDE6DC] bg-white px-3.5 py-2.5 text-left text-sm transition hover:border-[#29483D] hover:bg-[#F6F8F4] disabled:opacity-50"
                >
                  <span className="block font-medium text-[#29483D]">{choice.label}</span>
                  {choice.detail && (
                    <span className="mt-0.5 block max-w-64 text-xs text-[#7B877E]">
                      {choice.detail}
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}

          {busy && <div className="ml-10 text-xs text-[#7B877E]">Checking salon details…</div>}
          {error && (
            <div
              role="alert"
              className="ml-10 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              {error}
              <p className="mt-1 text-xs">
                Check that the backend is running and its Supabase settings are configured.
              </p>
            </div>
          )}
          <div ref={bottomRef} />
        </section>

        <form onSubmit={submit} className="border-t border-[#EFEDE7] bg-white p-4 sm:p-5">
          <div className="flex items-end gap-2 rounded-2xl border border-[#E2E6DF] bg-[#FBFCFA] p-2 focus-within:border-[#97AA9B]">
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
              className="max-h-28 min-h-10 flex-1 resize-y bg-transparent px-2 py-2 text-sm text-[#243C32] outline-none placeholder:text-[#9AA39C]"
            />
            <button
              type="submit"
              disabled={busy || !draft.trim()}
              className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#29483D] text-white transition hover:bg-[#203A31] disabled:cursor-not-allowed disabled:opacity-45"
              aria-label="Send message"
            >
              <Send className="size-4" />
            </button>
          </div>
          <p className="mt-2 text-center text-[11px] text-[#969E97]">
            Your booking is only placed after you confirm the details.
          </p>
        </form>
      </div>
    </main>
  );
}
