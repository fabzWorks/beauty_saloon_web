import { useCallback, useRef, useState, type ReactNode } from "react";
import { supabase } from "@/infrastructure/supabase/client";
import { getActiveTenantSlug } from "@/infrastructure/api/client";
import {
  AgentContext,
  type AgentChoice,
  type AgentMessage,
  type AgentState,
} from "./BookingAssistantContext";
const API_BASE_URL = (import.meta.env["VITE_API_BASE_URL"] || "http://localhost:4000").replace(
  /\/$/,
  "",
);

export function BookingAssistantProvider({ children }: { children: ReactNode }) {
  const [messages, setMessages] = useState<AgentMessage[]>([]);
  const [choices, setChoices] = useState<AgentChoice[]>([]);
  const [state, setState] = useState<AgentState>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const currentState = useRef<AgentState>({});
  const busyRef = useRef(false);
  const started = useRef(false);
  const messageId = useRef(0);

  const sendMessage = useCallback(async (text: string, showCustomerMessage = true) => {
    const message = text.trim();
    if (!message || busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError("");
    setChoices([]);
    if (showCustomerMessage) {
      setMessages((current) => [
        ...current,
        { id: ++messageId.current, from: "customer", text: message },
      ]);
    }

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const response = await fetch(`${API_BASE_URL}/api/agent/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-salon-slug": getActiveTenantSlug(),
          ...(session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {}),
        },
        body: JSON.stringify({ message, state: currentState.current }),
      });
      const payload = (await response.json()) as {
        reply?: string;
        state?: AgentState;
        choices?: AgentChoice[];
        booking?: unknown;
        error?: string;
      };
      if (!response.ok)
        throw new Error(payload.error || "The booking assistant could not respond.");

      const nextState = payload.state ?? {};
      currentState.current = nextState;
      setState(nextState);
      setChoices(payload.choices ?? []);
      setMessages((current) => [
        ...current,
        {
          id: ++messageId.current,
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
      busyRef.current = false;
      setBusy(false);
    }
  }, []);

  const start = useCallback(() => {
    if (started.current) return;
    started.current = true;
    void sendMessage("Hello", false);
  }, [sendMessage]);

  return (
    <AgentContext.Provider value={{ messages, choices, state, busy, error, start, sendMessage }}>
      {children}
    </AgentContext.Provider>
  );
}
