export type PaymentMethod = {
  id: string;
  name: string;
  account: string;
  accountTitle: string;
  note: string;
  needsReference: boolean;
};

export const PAYMENT_METHODS: PaymentMethod[] = [
  {
    id: "easypaisa",
    name: "EasyPaisa",
    account: "0333 5677334",
    accountTitle: "Hira Azhar",
    note: "Send the advance to our EasyPaisa account and share the TID below.",
    needsReference: true,
  },
  {
    id: "jazzcash",
    name: "JazzCash",
    account: "0333 5677334",
    accountTitle: "Hira Azhar",
    note: "Transfer via the JazzCash app or any retailer, then enter your transaction ID.",
    needsReference: true,
  },
  {
    id: "bank",
    name: "Bank Transfer / Raast",
    account: "PK00 MEZN 0000 0000 0000 0000",
    accountTitle: "Lush Beauty Salon",
    note: "IBAN transfer or Raast ID payment. Share the reference number after sending.",
    needsReference: true,
  },
  {
    id: "cash",
    name: "Cash on Arrival",
    account: "Pay at the salon",
    accountTitle: "Commercial Market branch",
    note: "Reserve your slot now and pay the full amount in cash when you arrive.",
    needsReference: false,
  },
];

export type PaymentPlan = "advance50" | "full" | "onplace";

export const PAYMENT_PLANS: { id: PaymentPlan; label: string; description: string }[] = [
  {
    id: "advance50",
    label: "50% advance",
    description: "Half now to lock the slot, the rest on the day of your appointment.",
  },
  {
    id: "full",
    label: "Pay in full",
    description: "Settle the whole amount now — nothing to pay at the salon.",
  },
  {
    id: "onplace",
    label: "Pay on place",
    description: "No online payment. Slot is held for 24 hours and confirmed by our team.",
  },
];

export function payableAmount(total: number, plan: PaymentPlan) {
  if (plan === "advance50") return Math.round(total / 2);
  if (plan === "full") return total;
  return 0;
}

export function pkr(amount: number) {
  return `Rs. ${amount.toLocaleString("en-PK")}`;
}
