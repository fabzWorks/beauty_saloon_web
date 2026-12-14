import { createFileRoute } from "@tanstack/react-router";
import { BookingAssistantChat } from "@/features/agent/BookingAssistantChat";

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

function BookingAssistantPage() {
  return (
    <main className="min-h-screen bg-[#F8F7F3] px-4 py-6 text-[#243C32] sm:px-6 sm:py-10">
      <BookingAssistantChat />
    </main>
  );
}
