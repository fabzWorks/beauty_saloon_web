import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { X } from "lucide-react";
import { apiRequest, getActiveTenantSlug, PUBLIC_DATA_REFRESH_MS } from "@/infrastructure/api/client";
import { useBranchStaff } from "@/features/salon/model/useBranchStaff";
import { WhatsAppButton } from "@/features/site/components/WhatsAppButton";

export const Route = createFileRoute("/portfolio")({
  head: () => ({
    meta: [
      { title: "Salon Portfolio & Gallery" },
      { name: "description", content: "Browse salon work and beauty looks from the selected branch." },
      { property: "og:title", content: "Salon Portfolio & Gallery" },
      { property: "og:description", content: "Beauty work from your selected salon branch." },
      { property: "og:url", content: "/portfolio" },
      { property: "og:type", content: "website" },
    ],
    links: [{ rel: "canonical", href: "/portfolio" }],
  }),
  component: PortfolioPage,
});

type GalleryItem = { id: string; branch_id: string | null; title: string; category: string; alt_text: string; image_url: string; sort_order: number };

function PortfolioPage() {
  const { selectedBranch, salonName } = useBranchStaff();
  const [filter, setFilter] = useState("All");
  const [open, setOpen] = useState<string | null>(null);
  const galleryQuery = useQuery({
    queryKey: ["public-gallery", getActiveTenantSlug()],
    queryFn: async () => (await apiRequest<{ data: GalleryItem[] }>("/api/public/gallery")).data,
    refetchInterval: PUBLIC_DATA_REFRESH_MS,
  });
  const visibleItems = useMemo(() => {
    const branchItems = (galleryQuery.data ?? []).filter((item) => !item.branch_id || item.branch_id === selectedBranch?.id);
    return filter === "All" ? branchItems : branchItems.filter((item) => item.category === filter);
  }, [galleryQuery.data, filter, selectedBranch?.id]);
  const categories = ["All", ...new Set((galleryQuery.data ?? []).filter((item) => !item.branch_id || item.branch_id === selectedBranch?.id).map((item) => item.category))];
  const openItem = visibleItems.find((item) => item.id === open);

  return (
    <section className="mx-auto page-shell py-14">
      <div className="text-center">
        <p className="font-script text-3xl text-primary">Our Work</p>
        <h1 className="mt-2 text-4xl">{salonName} Portfolio</h1>
        <p className="mx-auto mt-4 max-w-2xl text-muted-foreground">
          {selectedBranch ? `Beauty work from ${selectedBranch.name}.` : "Beauty work from our salon."}
        </p>
      </div>

      {categories.length > 1 && <div className="mt-8 flex flex-wrap justify-center gap-2">
        {categories.map((category) => <button key={category} type="button" onClick={() => setFilter(category)}
          className={`min-h-11 rounded-full border px-5 text-sm transition-colors ${filter === category ? "border-primary bg-primary text-primary-foreground" : "border-border hover:bg-accent"}`}>
          {category}
        </button>)}
      </div>}

      {galleryQuery.isLoading ? <p className="py-16 text-center text-sm text-muted-foreground">Loading portfolio…</p>
        : galleryQuery.isError ? <p role="alert" className="mx-auto mt-10 max-w-xl rounded-xl border border-destructive/30 p-5 text-center text-sm text-destructive">Could not load this salon’s portfolio. Please try again shortly.</p>
        : visibleItems.length ? <div className="mt-8 grid gap-3 sm:grid-cols-2 md:grid-cols-3">
          {visibleItems.map((item) => <button key={item.id} type="button" onClick={() => setOpen(item.id)}
            className="group overflow-hidden rounded-2xl" aria-label={`View larger: ${item.alt_text || item.title}`}>
            <img src={item.image_url} alt={item.alt_text || item.title} loading="lazy" width={900} height={1100}
              className="h-72 w-full object-cover transition-transform duration-500 group-hover:scale-105 md:h-96" />
            <span className="sr-only">{item.title}</span>
          </button>)}
        </div> : <div className="mx-auto mt-10 max-w-xl rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
          No portfolio images have been added{selectedBranch ? ` for ${selectedBranch.name}` : ""} yet.
        </div>}

      <div className="mt-12 rounded-2xl bg-blush p-8 text-center">
        <h2 className="text-2xl">Love a look you see?</h2>
        <p className="mt-2 text-sm text-muted-foreground">Send us the reference on WhatsApp and we’ll recreate it for you.</p>
        <WhatsAppButton className="mt-5" message="Hi, I saw a look on your portfolio page and would like to book something similar." />
      </div>

      {openItem && <div className="fixed inset-0 z-[60] flex items-center justify-center bg-foreground/80 p-4" role="dialog" aria-modal="true" onClick={() => setOpen(null)}>
        <button type="button" aria-label="Close image" onClick={() => setOpen(null)} className="absolute top-5 right-5 inline-flex size-11 items-center justify-center rounded-full bg-card"><X className="size-5" /></button>
        <img src={openItem.image_url} alt={openItem.alt_text || openItem.title} className="max-h-[85vh] w-auto rounded-2xl object-contain" />
      </div>}
    </section>
  );
}
