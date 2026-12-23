import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Heart, Star } from "lucide-react";
import { apiRequest } from "@/infrastructure/api/client";
import { supabase } from "@/infrastructure/supabase/client";

type Review = { id: string; reviewer_name: string; rating: number; comment: string; created_at: string; verified_visit?:boolean; has_handover_proof?:boolean };
type Summary = { averageRating: number; reviewCount: number; reviews: Review[] };

export function ServiceFeedback({ serviceId, compact = false }: { serviceId: string; compact?: boolean }) {
  const [favorite, setFavorite] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [summary, setSummary] = useState<Summary>({ averageRating: 0, reviewCount: 0, reviews: [] });
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  const refresh = async () => {
    const { data: publicData } = await apiRequest<{ data: Summary }>(`/api/public/services/${encodeURIComponent(serviceId)}/reviews`);
    setSummary(publicData);
    if (compact) return;
    const sessionResult = await supabase.auth.getSession();
    const session = sessionResult.data.session;
    setSignedIn(!!session);
    if (session) {
      const favData = await apiRequest<{ data: string[] }>("/api/customer/favorites");
      setFavorite(favData.data.includes(serviceId));
    }
  };

  useEffect(() => { void refresh().catch(() => setNotice("Ratings could not be loaded right now.")); }, [serviceId, compact]);

  const toggleFavorite = async () => {
    if (!signedIn) return;
    setBusy(true); setNotice("");
    try {
      await apiRequest(`/api/customer/favorites/${encodeURIComponent(serviceId)}`, { method: favorite ? "DELETE" : "PUT" });
      setFavorite(!favorite);
    } catch (error) { setNotice((error as Error).message); }
    finally { setBusy(false); }
  };


  return <section className={compact ? "" : "mt-5 border-t border-border pt-5"}>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="inline-flex items-center gap-1.5 text-sm" aria-label={`${summary.averageRating.toFixed(1)} out of 5 from ${summary.reviewCount} reviews`}>
        <Star className="size-4 fill-amber-400 text-amber-400" aria-hidden />
        <span className="font-medium">{summary.reviewCount ? summary.averageRating.toFixed(1) : "No ratings yet"}</span>
        <span className="text-muted-foreground">({summary.reviewCount})</span>
      </div>
      {!compact && (signedIn ? <button type="button" disabled={busy} onClick={() => void toggleFavorite()} aria-label={favorite ? "Remove favorite" : "Add favorite"} className="inline-flex size-10 items-center justify-center rounded-full border border-border hover:bg-accent disabled:opacity-50">
        <Heart className={`size-5 ${favorite ? "fill-primary text-primary" : ""}`} />
      </button> : <Link to="/customer-login" className="text-xs text-primary">Sign in to save</Link>)}
    </div>
    {!compact && <>
      <div className="mt-4 space-y-3">
        {summary.reviews.length ? summary.reviews.map((review) => <article key={review.id} className="rounded-xl bg-accent/40 p-3">
          <div className="flex items-center justify-between gap-3"><span className="text-sm font-medium">{review.reviewer_name}{review.verified_visit&&<span className="ml-2 rounded-full bg-whatsapp/15 px-2 py-1 text-[10px] text-whatsapp">Verified Visit{review.has_handover_proof?" · Proof":""}</span>}</span><span className="inline-flex items-center gap-1 text-xs"><Star className="size-3 fill-amber-400 text-amber-400" />{review.rating}/5</span></div>
          <p className="mt-1 text-sm text-muted-foreground">{review.comment}</p>
        </article>) : <p className="text-sm text-muted-foreground">Be the first to share your experience.</p>}
      </div>
      <p className="mt-4 text-sm text-muted-foreground">Complete a salon booking to leave a verified review from My Bookings.</p>
    </>}
    {!!notice && <p role="status" className="mt-2 text-sm text-muted-foreground">{notice}</p>}
  </section>;
}
