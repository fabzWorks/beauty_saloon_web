import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { DeskApp } from "@/components/admin/DeskApp";
import { useSalonDemo } from "@/lib/salon-demo";

export const Route = createFileRoute("/desk")({
  head: () => ({
    meta: [
      { title: "Admin Desk | Lush Beauty Salon" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: DeskRoute,
});

function DeskRoute() {
  const { session } = useSalonDemo();
  const navigate = useNavigate();

  useEffect(() => {
    if (!session) void navigate({ to: "/desk/login" });
  }, [session, navigate]);

  if (!session) {
    return <div className="grid min-h-screen place-items-center text-sm text-muted-foreground">Opening sign in…</div>;
  }

  return <DeskApp />;
}
