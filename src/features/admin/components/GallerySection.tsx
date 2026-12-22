import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ImagePlus, Pencil, Trash2 } from "lucide-react";
import { apiRequest, getActiveTenantSlug } from "@/infrastructure/api/client";
import { SalonImageUpload } from "@/shared/components/SalonImageUpload";
import { SalonLoader } from "@/shared/components/SalonLoader";

type GalleryItem = {
  id: string;
  branch_id: string | null;
  title: string;
  category: string;
  alt_text: string;
  image_url: string;
  is_active: boolean;
  sort_order: number;
};
type Branch = { id: string; name: string; is_active: boolean };
type Form = Omit<GalleryItem, "id">;
const EMPTY: Form = { branch_id: null, title: "", category: "Bridal", alt_text: "", image_url: "", is_active: true, sort_order: 0 };
const CATEGORIES = ["Bridal", "Party", "Hair", "Salon", "Mehndi", "Walima", "Nails", "Skin", "Other"];
const inputClass = "mt-2 min-h-11 w-full rounded-xl border border-[#DDE4DD] bg-white px-3 text-sm outline-none focus:border-[#29483D]";

export function GallerySection() {
  const client = useQueryClient();
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState<Form>(EMPTY);
  const [error, setError] = useState("");
  const itemsQuery = useQuery({
    queryKey: ["admin-gallery"],
    queryFn: async () => (await apiRequest<{ data: GalleryItem[] }>("/api/admin/gallery")).data,
  });
  const branchesQuery = useQuery({
    queryKey: ["admin-gallery-branches"],
    queryFn: async () => (await apiRequest<{ data: Branch[] }>("/api/admin/branches")).data,
  });
  const save = useMutation({
    mutationFn: async () => {
      if (!form.title.trim() || !form.image_url) throw new Error("Add a title and upload an image first.");
      const payload = { ...form, title: form.title.trim(), category: form.category.trim() || "Other", alt_text: form.alt_text.trim() || form.title.trim() };
      await apiRequest(editing ? `/api/admin/gallery/${editing}` : "/api/admin/gallery", {
        method: editing ? "PATCH" : "POST", body: JSON.stringify(payload),
      });
    },
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ["admin-gallery"] });
      await client.invalidateQueries({ queryKey: ["public-gallery"] });
      setForm(EMPTY); setEditing(null); setError("");
    },
    onError: (cause) => setError((cause as Error).message),
  });
  const remove = useMutation({
    mutationFn: (id: string) => apiRequest(`/api/admin/gallery/${id}`, { method: "DELETE" }),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ["admin-gallery"] });
      await client.invalidateQueries({ queryKey: ["public-gallery"] });
    },
    onError: (cause) => setError((cause as Error).message),
  });

  if (itemsQuery.isLoading || branchesQuery.isLoading) return <SalonLoader message="Loading gallery" />;
  if (itemsQuery.isError || branchesQuery.isError) return <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">Could not load gallery: {itemsQuery.error?.message ?? branchesQuery.error?.message}</p>;

  const items = itemsQuery.data ?? [];
  const branches = branchesQuery.data ?? [];
  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm((old) => ({ ...old, [key]: value }));
  function edit(item: GalleryItem) {
    const { id, ...rest } = item;
    setEditing(id); setForm(rest); setError("");
  }

  return <div className="mx-auto max-w-[1400px] space-y-6">
    <div>
      <p className="text-sm font-medium text-[#9A8B70]">Website content</p>
      <h1 className="mt-1 text-3xl font-semibold text-[#29483D]">Portfolio Gallery</h1>
      <p className="mt-2 text-sm text-[#89938C]">Upload salon work and choose whether it appears for one branch or all branches.</p>
    </div>
    <form onSubmit={(event) => { event.preventDefault(); save.mutate(); }} className="grid gap-4 rounded-2xl border border-[#E9EDE8] bg-white p-5 sm:grid-cols-2 lg:grid-cols-3">
      <label className="text-sm font-medium text-[#29483D]">Photo title<input className={inputClass} value={form.title} onChange={(e) => set("title", e.target.value)} placeholder="Bridal makeup look" /></label>
      <label className="text-sm font-medium text-[#29483D]">Category<select className={inputClass} value={form.category} onChange={(e) => set("category", e.target.value)}>{CATEGORIES.map((category) => <option key={category} value={category}>{category}</option>)}</select></label>
      <label className="text-sm font-medium text-[#29483D]">Branch<select className={inputClass} value={form.branch_id ?? ""} onChange={(e) => set("branch_id", e.target.value || null)}><option value="">Show at every branch</option>{branches.filter((branch) => branch.is_active).map((branch) => <option key={branch.id} value={branch.id}>{branch.name}</option>)}</select></label>
      <label className="text-sm font-medium text-[#29483D] sm:col-span-2">Image description<input className={inputClass} value={form.alt_text} onChange={(e) => set("alt_text", e.target.value)} placeholder="Describe the photo for accessibility" /></label>
      <div><SalonImageUpload tenantSlug={getActiveTenantSlug()} folder="gallery" label="Portfolio image *" value={form.image_url} onChange={(url) => set("image_url", url)} /></div>
      <label className="flex items-center gap-2 text-sm text-[#29483D]"><input type="checkbox" checked={form.is_active} onChange={(e) => set("is_active", e.target.checked)} /> Show on website</label>
      {error && <p role="alert" className="text-sm text-red-700 sm:col-span-2 lg:col-span-3">{error}</p>}
      <div className="flex gap-2 sm:col-span-2 lg:col-span-3"><button disabled={save.isPending} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#29483D] px-5 text-sm font-medium text-white disabled:opacity-60"><ImagePlus className="size-4" />{save.isPending ? "Saving…" : editing ? "Save photo" : "Add to gallery"}</button>{editing && <button type="button" onClick={() => { setEditing(null); setForm(EMPTY); setError(""); }} className="min-h-11 rounded-full border px-5 text-sm">Cancel</button>}</div>
    </form>
    {items.length ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{items.map((item) => <article key={item.id} className="overflow-hidden rounded-2xl border border-[#E9EDE8] bg-white"><img src={item.image_url} alt={item.alt_text || item.title} className="h-52 w-full object-cover" /><div className="space-y-3 p-4"><div><h2 className="font-semibold text-[#29483D]">{item.title}</h2><p className="text-xs text-[#89938C]">{item.category} · {item.branch_id ? branches.find((branch) => branch.id === item.branch_id)?.name ?? "Branch" : "All branches"} · {item.is_active ? "Visible" : "Hidden"}</p></div><div className="flex gap-2"><button onClick={() => edit(item)} className="inline-flex min-h-9 items-center gap-2 rounded-lg px-3 text-sm hover:bg-[#F5F7F4]"><Pencil className="size-4" /> Edit</button><button disabled={remove.isPending} onClick={() => remove.mutate(item.id)} className="inline-flex min-h-9 items-center gap-2 rounded-lg px-3 text-sm text-red-600 hover:bg-red-50"><Trash2 className="size-4" /> Remove</button></div></div></article>)}</div> : <div className="rounded-2xl border border-dashed border-[#CDD8CD] bg-white p-10 text-center text-sm text-[#89938C]">No portfolio photos yet. Upload the salon’s first photo above.</div>}
  </div>;
}
