import { jsPDF } from "jspdf";
import { SALON } from "@/features/salon/model/config";

export type ReceiptData = {
  reference: string;
  name: string;
  phone: string;
  service: string;
  date: string;
  slot: string;
  plan: string;
  method: string;
  transactionId: string;
  paidNow: string;
  balance: string;
  total: string;
};

/** Builds and downloads a booking receipt PDF (browser only). */
export function downloadReceipt(data: ReceiptData) {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth();
  const left = 56;
  const right = pageW - 56;

  doc.setFillColor(183, 110, 121);
  doc.rect(0, 0, pageW, 96, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("times", "bold");
  doc.setFontSize(24);
  doc.text("Lush Beauty Salon", left, 46);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text("Commercial Market Branch, Rawalpindi", left, 66);
  doc.setFontSize(9);
  doc.text("BOOKING RECEIPT", right, 46, { align: "right" });
  doc.text(new Date().toLocaleString("en-GB"), right, 66, { align: "right" });

  doc.setTextColor(30, 30, 30);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("Booking reference", left, 140);
  doc.setFontSize(22);
  doc.setTextColor(150, 80, 95);
  doc.text(data.reference, left, 166);

  doc.setDrawColor(220, 200, 205);
  doc.line(left, 186, right, 186);

  const rows: [string, string][] = [
    ["Name", data.name],
    ["Phone", data.phone],
    ["Service", data.service],
    ["Date", data.date],
    ["Time", data.slot || "Flexible"],
    ["Payment plan", data.plan],
    ["Payment method", data.method],
    ["Transaction ID", data.transactionId || "—"],
  ];

  let y = 214;
  doc.setFontSize(11);
  for (const [label, value] of rows) {
    doc.setTextColor(110, 110, 110);
    doc.setFont("helvetica", "normal");
    doc.text(label, left, y);
    doc.setTextColor(30, 30, 30);
    doc.setFont("helvetica", "bold");
    doc.text(String(value), right, y, { align: "right" });
    y += 26;
  }

  y += 6;
  doc.setDrawColor(220, 200, 205);
  doc.line(left, y, right, y);
  y += 28;

  const totals: [string, string][] = [
    ["Total amount", data.total],
    ["Paid now", data.paidNow],
    ["Balance at salon", data.balance],
  ];
  for (const [label, value] of totals) {
    doc.setTextColor(110, 110, 110);
    doc.setFont("helvetica", "normal");
    doc.text(label, left, y);
    doc.setTextColor(30, 30, 30);
    doc.setFont("helvetica", "bold");
    doc.text(value, right, y, { align: "right" });
    y += 24;
  }

  y += 24;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(110, 110, 110);
  doc.text(
    doc.splitTextToSize(
      `This receipt confirms your booking request. Your appointment is confirmed once our team replies on WhatsApp. Address: ${SALON.shortAddress}. Phone/WhatsApp: ${SALON.phonePrimary}. Open ${SALON.hours}.`,
      right - left,
    ),
    left,
    y,
  );

  doc.save(`Lush-Booking-${data.reference}.pdf`);
}
