import { createContext, useContext } from "react";

export type AgentState = {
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

export type AgentChoice = { value: string; label: string; detail?: string };
export type AgentMessage = {
  id: number;
  from: "assistant" | "customer";
  text: string;
  success?: boolean;
};

export type AgentContextValue = {
  messages: AgentMessage[];
  choices: AgentChoice[];
  state: AgentState;
  busy: boolean;
  error: string;
  start: () => void;
  sendMessage: (message: string, showCustomerMessage?: boolean) => Promise<void>;
};

export const AgentContext = createContext<AgentContextValue | null>(null);

export function useBookingAssistant() {
  const value = useContext(AgentContext);
  if (!value) throw new Error("useBookingAssistant must be used within BookingAssistantProvider");
  return value;
}
