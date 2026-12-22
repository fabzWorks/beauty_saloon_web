import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Heart, Trash2 } from "lucide-react";
import { apiRequest, getActiveTenantSlug } from "@/infrastructure/api/client";
import { supabase } from "@/infrastructure/supabase/client";
import { fetchPublicServices, PUBLIC_SERVICES_QUERY_KEY } from "@/features/catalog/api/public-services";
import { ServiceFeedback } from "@/features/catalog/components/ServiceFeedback";
import { useSalonBranding } from "@/features/salon/model/useSalonBranding";

export const Route = createFileRoute("/favorites")({ component: FavoritesPage });

function FavoritesPage() {
  const { salonName } = useSalonBranding();
  const queryClient = useQueryClient();
  const [signedIn, setSignedIn] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  useEffect(() => {
    let alive = true;
    void supabase.auth.getSession().then(({ data }) => { if (alive) { setSignedIn(!!data.session); setAuthReady(true); } });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => { setSignedIn(!!session); setAuthReady(true); });
    return () => { alive = false; listener.subscription.unsubscribe(); };
  }, []);

  const favoritesQuery = useQuery({
    queryKey: ["customer-favorites", getActiveTenantSlug(), signedIn],
    queryFn: async () => (await apiRequest<{ data: string[] }>("/api/customer/favorites")).data,
    enabled: authReady && signedIn,
  });
  const servicesQuery = useQuery({
    queryKey: [...PUBLIC_SERVICES_QUERY_KEY, getActiveTenantSlug()],
    queryFn: fetchPublicServices,
  });
  const remove = useMutation({
    mutationFn: (id: string) => apiRequest(`/api/customer/favorites/${encodeURIComponent(id)}`, { method: "DELETE" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["customer-favorites"] }),
  });
  const services = (servicesQuery.data ?? []).filter((service) => favoritesQuery.data?.includes(service.id));

  return <main className="page-shell min-h-[65vh] py-12">
    <p className="font-script text-3xl text-primary">Saved for later</p>
    <h1 className="mt-1 text-4xl">Favorite services</h1>
    <p className="mt-2 text-muted-foreground">Your saved services at {salonName}.</p>
    {!authReady && <p className="mt-8 text-sm text-muted-foreground">Loading account…</p>}
    {authReady && !signedIn && <div className="mt-8 rounded-2xl border border-border bg-card p-8 text-center">
      <Heart className="mx-auto size-10 text-primary" />
      <h2 className="mt-3 text-xl">Sign in to see your favorites</h2>
      <Link to="/customer-login" className="mt-5 inline-flex min-h-11 items-center rounded-full bg-primary px-6 text-sm font-medium text-primary-foreground">Sign in</Link>
    </div>}
    {signedIn && favoritesQuery.isLoading && <p className="mt-8 text-sm text-muted-foreground">Loading your saved services…</p>}
    {signedIn && favoritesQuery.isError && <p role="alert" className="mt-8 rounded-xl border border-destructive/40 p-4 text-destructive">{(favoritesQuery.error as Error).message}</p>}
    {signedIn && !favoritesQuery.isLoading && !favoritesQuery.isError && services.length === 0 && <div className="mt-8 rounded-2xl border border-dashed border-border p-10 text-center">
      <Heart className="mx-auto size-9 text-primary" /><h2 className="mt-3 text-xl">No favorite services yet</h2>
      <p className="mt-2 text-sm text-muted-foreground">Open a service and tap its heart to save it here.</p>
      <Link to="/services" className="mt-5 inline-flex min-h-11 items-center rounded-full bg-primary px-6 text-sm font-medium text-primary-foreground">Explore services</Link>
    </div>}
    <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {services.map((service) => <article key={service.id} className="overflow-hidden rounded-2xl border border-border bg-card">
        <img src={service.image} alt={service.name} className="h-52 w-full object-cover" />
        <div className="p-5"><h2 className="text-xl">{service.name}</h2><p className="mt-1 text-sm text-muted-foreground">{service.price} · {service.duration}</p>
          <ServiceFeedback serviceId={service.id} compact />
          <div className="mt-4 flex gap-2">
            <Link to="/booking" search={{ service: service.id }} className="inline-flex min-h-10 items-center rounded-full bg-primary px-4 text-sm font-medium text-primary-foreground">Book now</Link>
            <button type="button" onClick={() => remove.mutate(service.id)} disabled={remove.isPending} className="inline-flex min-h-10 items-center gap-2 rounded-full border border-border px-4 text-sm disabled:opacity-50"><Trash2 className="size-4" /> Remove</button>
          </div>
        </div>
      </article>)}
    </div>
  </main>;
}
