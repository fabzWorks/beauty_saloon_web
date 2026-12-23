import { useEffect, useState } from "react";
import { Eye, EyeOff, Gift, Plus, Trash2 } from "lucide-react";
import { apiRequest } from "@/infrastructure/api/client";
import { SalonImageUpload } from "@/shared/components/SalonImageUpload";
import { getActiveTenantSlug } from "@/infrastructure/api/client";

type Offer = {
  id: string;
  title: string;
  description: string;
  terms: string;
  gift: string;
  discount_type: "percent" | "fixed" | "deal";
  discount_value: number;
  service_id: string | null;
  image_url: string | null;
  starts_at: string;
  expires_at: string;
  is_active: boolean;
};
type Service = { id: string; name: string; amount: number };
type Form = {
  title: string;
  description: string;
  terms: string;
  gift: string;
  discountType: "percent" | "fixed" | "deal";
  discountValue: string;
  serviceId: string;
  imageUrl: string;
  startsAt: string;
  expiresAt: string;
};
const blank: Form = {
  title: "",
  description: "",
  terms: "",
  gift: "",
  discountType: "percent",
  discountValue: "",
  serviceId: "",
  imageUrl: "",
  startsAt: "",
  expiresAt: "",
};
const localInput = (value: string) => {
  const d = new Date(value);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};
export function OffersSection() {
  const [offers, setOffers] = useState<Offer[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [form, setForm] = useState<Form>(blank);
  const [editing, setEditing] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const load = async () => {
    try {
      const [{ data: offerData }, { data: serviceData }] = await Promise.all([
        apiRequest<{ data: Offer[] }>("/api/admin/loyalty/offers"),
        apiRequest<{ data: Service[] }>("/api/public/services"),
      ]);
      setOffers(offerData);
      setServices(serviceData);
    } catch (error) {
      setMessage((error as Error).message);
    }
  };
  useEffect(() => {
    void load();
  }, []);
  const update = (key: keyof Form, value: string) =>
    setForm((current) => ({ ...current, [key]: value }));
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const payload = {
        title: form.title.trim(),
        description: form.description.trim(),
        terms: form.terms.trim(),
        gift: form.gift.trim(),
        discountType: form.discountType,
        discountValue: form.discountType === "deal" ? 0 : Number(form.discountValue),
        serviceId: form.serviceId || null,
        imageUrl: form.imageUrl || null,
        startsAt: new Date(form.startsAt).toISOString(),
        expiresAt: new Date(form.expiresAt).toISOString(),
      };
      await apiRequest(
        editing ? `/api/admin/loyalty/offers/${editing}` : "/api/admin/loyalty/offers",
        { method: editing ? "PATCH" : "POST", body: JSON.stringify(payload) },
      );
      setForm(blank);
      setEditing(null);
      setMessage(editing ? "Offer updated." : "Offer saved and scheduled.");
      await load();
    } catch (error) {
      setMessage((error as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const edit = (offer: Offer) => {
    setEditing(offer.id);
    setForm({
      title: offer.title,
      description: offer.description,
      terms: offer.terms ?? "",
      gift: offer.gift,
      discountType: offer.discount_type,
      discountValue: String(offer.discount_value),
      serviceId: offer.service_id ?? "",
      imageUrl: offer.image_url ?? "",
      startsAt: localInput(offer.starts_at),
      expiresAt: localInput(offer.expires_at),
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const toggle = async (offer: Offer) => {
    try {
      await apiRequest(`/api/admin/loyalty/offers/${offer.id}`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: !offer.is_active }),
      });
      await load();
    } catch (error) {
      setMessage((error as Error).message);
    }
  };
  const end = async (offer: Offer) => {
    if (!window.confirm(`End ${offer.title}? Past booking records will be kept.`)) return;
    try {
      await apiRequest(`/api/admin/loyalty/offers/${offer.id}`, { method: "DELETE" });
      await load();
    } catch (error) {
      setMessage((error as Error).message);
    }
  };
  const now = Date.now();
  const benefit = (offer: Offer) =>
    offer.discount_type === "percent"
      ? `${offer.discount_value}% off`
      : offer.discount_type === "fixed"
        ? `Rs. ${offer.discount_value.toLocaleString()} off`
        : offer.gift;
  return (
    <section className="mx-auto max-w-[1200px]">
      <div className="flex items-start gap-3">
        <div className="rounded-xl bg-[#FBEAF0] p-3 text-[#C54A76]">
          <Gift className="size-5" />
        </div>
        <div>
          <p className="text-sm font-medium text-[#9A8B70]">
            Campaigns · available to all customers
          </p>
          <h1 className="mt-1 text-3xl font-semibold text-[#29483D]">Offers & deals</h1>
          <p className="mt-2 max-w-2xl text-sm text-[#89938C]">
            Create a percent discount, fixed discount, or a salon deal. Set its exact start and end,
            and choose one service or all services.
          </p>
        </div>
      </div>
      <form
        onSubmit={submit}
        className="mt-6 grid gap-4 rounded-2xl border border-[#E9EDE8] bg-white p-5 md:grid-cols-2"
      >
        <div className="md:col-span-2 flex items-center justify-between">
          <h2 className="text-lg font-semibold">{editing ? "Edit offer" : "Create an offer"}</h2>
          {editing && (
            <button
              type="button"
              onClick={() => {
                setEditing(null);
                setForm(blank);
              }}
              className="text-sm underline"
            >
              Cancel edit
            </button>
          )}
        </div>
        <label className="text-sm">
          Offer name
          <input
            required
            maxLength={120}
            value={form.title}
            onChange={(e) => update("title", e.target.value)}
            placeholder="Christmas beauty deal"
            className="mt-1 min-h-11 w-full rounded-xl border px-3"
          />
        </label>
        <label className="text-sm">
          Offer type
          <select
            value={form.discountType}
            onChange={(e) => update("discountType", e.target.value as Form["discountType"])}
            className="mt-1 min-h-11 w-full rounded-xl border bg-white px-3"
          >
            <option value="percent">Percent off</option>
            <option value="fixed">Fixed amount off</option>
            <option value="deal">Custom deal / gift</option>
          </select>
        </label>
        {form.discountType === "deal" ? (
          <label className="text-sm">
            Deal details
            <input
              required
              maxLength={240}
              value={form.gift}
              onChange={(e) => update("gift", e.target.value)}
              placeholder="Free hair treatment with bridal makeup"
              className="mt-1 min-h-11 w-full rounded-xl border px-3"
            />
          </label>
        ) : (
          <label className="text-sm">
            Discount {form.discountType === "percent" ? "(%)" : "(PKR)"}
            <input
              required
              min="1"
              max={form.discountType === "percent" ? 100 : 100000}
              type="number"
              value={form.discountValue}
              onChange={(e) => update("discountValue", e.target.value)}
              className="mt-1 min-h-11 w-full rounded-xl border px-3"
            />
          </label>
        )}
        <label className="text-sm">
          Offer details
          <input
            value={form.description}
            onChange={(e) => update("description", e.target.value)}
            placeholder="Terms or short description"
            className="mt-1 min-h-11 w-full rounded-xl border px-3"
          />
        </label>
        <label className="text-sm md:col-span-2">
          Terms and conditions (optional)
          <textarea
            rows={3}
            maxLength={2000}
            value={form.terms}
            onChange={(e) => update("terms", e.target.value)}
            placeholder="For example: valid at PWD branch, one use per customer."
            className="mt-1 w-full rounded-xl border px-3 py-2"
          />
        </label>
        <label className="text-sm">
          Applies to
          <select
            value={form.serviceId}
            onChange={(e) => update("serviceId", e.target.value)}
            className="mt-1 min-h-11 w-full rounded-xl border bg-white px-3"
          >
            <option value="">All active services</option>
            {services.map((service) => (
              <option key={service.id} value={service.id}>
                {service.name}
              </option>
            ))}
          </select>
        </label>
        <div className="md:col-span-2">
          <SalonImageUpload
            tenantSlug={getActiveTenantSlug()}
            folder="offers"
            label="Offer image (optional)"
            value={form.imageUrl}
            onChange={(url) => update("imageUrl", url)}
          />
          <p className="mt-1 text-xs text-[#89938C]">
            Stored in the salon-media bucket and shown on customer offer cards.
          </p>
        </div>
        <label className="text-sm">
          Starts
          <input
            required
            type="datetime-local"
            value={form.startsAt}
            onChange={(e) => update("startsAt", e.target.value)}
            className="mt-1 min-h-11 w-full rounded-xl border px-3"
          />
        </label>
        <label className="text-sm">
          Ends
          <input
            required
            type="datetime-local"
            value={form.expiresAt}
            onChange={(e) => update("expiresAt", e.target.value)}
            className="mt-1 min-h-11 w-full rounded-xl border px-3"
          />
        </label>
        <button
          disabled={busy}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#29483D] px-5 text-sm font-medium text-white"
        >
          <Plus className="size-4" />
          {busy ? "Saving…" : editing ? "Save offer" : "Create offer"}
        </button>
        {message && (
          <p role="status" className="self-center text-sm">
            {message}
          </p>
        )}
      </form>
      <div className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {offers.map((offer) => {
          const live =
            offer.is_active &&
            Date.parse(offer.starts_at) <= now &&
            Date.parse(offer.expires_at) > now;
          const expired = Date.parse(offer.expires_at) <= now;
          const service = services.find((item) => item.id === offer.service_id);
          const discount = service
            ? offer.discount_type === "percent"
              ? Math.round((service.amount * offer.discount_value) / 100)
              : offer.discount_type === "fixed"
                ? Math.min(service.amount, offer.discount_value)
                : 0
            : null;
          return (
            <article
              key={offer.id}
              className="flex flex-col rounded-2xl border border-[#E6EAE5] bg-white p-5 shadow-sm"
            >
              {offer.image_url && (
                <img
                  src={offer.image_url}
                  alt={`${offer.title} offer`}
                  className="mb-4 h-40 w-full rounded-xl object-cover"
                />
              )}
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-lg font-semibold text-[#29483D]">{offer.title}</h2>
                  <p className="mt-1 text-sm text-[#748078]">
                    {offer.description || "Available to all salon customers."}
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-3 py-1 text-xs ${live ? "bg-emerald-100 text-emerald-800" : expired ? "bg-gray-100 text-gray-600" : "bg-amber-100 text-amber-800"}`}
                >
                  {!offer.is_active ? "Hidden" : live ? "Live" : expired ? "Ended" : "Scheduled"}
                </span>
              </div>
              <p className="mt-4 text-xl font-semibold text-[#C54A76]">{benefit(offer)}</p>
              <p className="mt-1 text-sm">
                {offer.service_id
                  ? `Service: ${service?.name ?? "Selected service"}`
                  : "All services"}
              </p>
              {service && discount !== null && offer.discount_type !== "deal" && (
                <p className="mt-2 text-sm">
                  <span className="text-[#89938C] line-through">
                    Rs. {service.amount.toLocaleString()}
                  </span>{" "}
                  <span className="font-semibold text-[#29483D]">
                    → Rs. {(service.amount - discount).toLocaleString()}
                  </span>
                </p>
              )}
              {offer.terms && (
                <p className="mt-2 whitespace-pre-wrap text-xs text-[#748078]">
                  Terms: {offer.terms}
                </p>
              )}
              <p className="mt-3 text-xs text-[#89938C]">
                {new Date(offer.starts_at).toLocaleString()}
                <br />
                to {new Date(offer.expires_at).toLocaleString()}
              </p>
              <div className="mt-auto flex flex-wrap gap-2 pt-4">
                <button
                  type="button"
                  onClick={() => edit(offer)}
                  className="rounded-full border px-3 py-2 text-sm"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => void toggle(offer)}
                  className="inline-flex items-center gap-1 rounded-full border px-3 py-2 text-sm"
                >
                  {offer.is_active ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  {offer.is_active ? "Hide" : "Show"}
                </button>
                <button
                  type="button"
                  onClick={() => void end(offer)}
                  className="inline-flex items-center gap-1 rounded-full border border-rose-200 px-3 py-2 text-sm text-rose-700"
                >
                  <Trash2 className="size-4" />
                  End
                </button>
              </div>
            </article>
          );
        })}
      </div>
      {offers.length === 0 && (
        <div className="mt-7 rounded-2xl border border-dashed p-10 text-center text-sm text-muted-foreground">
          No offers yet. Add your first offer above.
        </div>
      )}
    </section>
  );
}
