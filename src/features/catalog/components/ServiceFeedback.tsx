import { useEffect, useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { Heart, Star } from "lucide-react";
import { apiRequest } from "@/infrastructure/api/client";
import { supabase } from "@/infrastructure/supabase/client";

type Review = { id: string; reviewer_name: string; rating: number; comment: string; created_at: string };
type Summary = { averageRating: number; reviewCount: number; reviews: Review[] };

export function ServiceFeedback({ serviceId, compact = false }: { serviceId: string; compact?: boolean }) {
  const [favorite, setFavorite] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [summary, setSummary] = useState<Summary>({ averageRating: 0, reviewCount: 0, reviews: [] });
  const [own, setOwn] = useState<Review | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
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
      const [favData, ownData] = await Promise.all([
        apiRequest<{ data: string[] }>("/api/customer/favorites"),
        apiRequest<{ data: Review | null }>(`/api/customer/services/${encodeURIComponent(serviceId)}/review`),
      ]);
      setFavorite(favData.data.includes(serviceId));
      setOwn(ownData.data);
      if (ownData.data) { setRating(ownData.data.rating); setComment(ownData.data.comment); }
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

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!signedIn || !comment.trim()) return;
    setBusy(true); setNotice("");
    try {
      await apiRequest(`/api/customer/services/${encodeURIComponent(serviceId)}/review`, { method: "PUT", body: JSON.stringify({ rating, comment: comment.trim() }) });
      await refresh();
      setNotice("Your rating and review have been saved.");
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
          <div className="flex items-center justify-between gap-3"><span className="text-sm font-medium">{review.reviewer_name}</span><span className="inline-flex items-center gap-1 text-xs"><Star className="size-3 fill-amber-400 text-amber-400" />{review.rating}/5</span></div>
          <p className="mt-1 text-sm text-muted-foreground">{review.comment}</p>
        </article>) : <p className="text-sm text-muted-foreground">Be the first to share your experience.</p>}
      </div>
      {signedIn ? <form onSubmit={submit} className="mt-4 border-t border-border pt-4">
        <p className="text-sm font-medium">{own ? "Update your review" : "Rate this service"}</p>
        <div className="mt-2 flex gap-1" aria-label={`Selected rating: ${rating} out of 5`}>
          {[1, 2, 3, 4, 5].map((value) => <button key={value} type="button" onClick={() => setRating(value)} aria-label={`Rate ${value} stars`}><Star className={`size-6 ${value <= rating ? "fill-amber-400 text-amber-400" : "text-muted-foreground"}`} /></button>)}
        </div>
        <textarea required maxLength={1000} value={comment} onChange={(event) => setComment(event.target.value)} placeholder="Share your experience" className="mt-3 min-h-20 w-full rounded-xl border border-border bg-background p-3 text-sm" />
        <button disabled={busy || !comment.trim()} className="mt-2 min-h-10 rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground disabled:opacity-50">{busy ? "Saving…" : own ? "Update review" : "Submit review"}</button>
      </form> : <p className="mt-4 text-sm text-muted-foreground"><Link to="/customer-login" className="text-primary underline">Sign in</Link> to rate and review this service.</p>}
    </>}
    {!!notice && <p role="status" className="mt-2 text-sm text-muted-foreground">{notice}</p>}
  </section>;
}
