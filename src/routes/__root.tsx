import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "@/shared/lib/errors/lovable-error-reporting";
import { Header } from "@/features/site/components/Header";
import { Footer } from "@/features/site/components/Footer";
import { StickyCTA } from "@/features/site/components/StickyCTA";
import { BookingAssistantProvider } from "@/features/agent/BookingAssistantProvider";
import { BookingAssistantWidget } from "@/features/agent/BookingAssistantWidget";
import { SelectedBranchProvider } from "@/features/salon/model/SelectedBranchProvider";
import { apiRequest, getActiveTenantSlug } from "@/infrastructure/api/client";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  console.error(error);
  const router = useRouter();

  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Lush Beauty Salon | Best Bridal Makeup in Rawalpindi" },
      {
        name: "description",
        content:
          "Bridal & party makeup, hair and skincare at Lush Beauty Salon, Commercial Market Rawalpindi.",
      },
      { name: "author", content: "Lush Beauty Salon by Hira Azhar" },
      { property: "og:site_name", content: "Lush Beauty Salon Rawalpindi" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      {
        rel: "preconnect",
        href: "https://fonts.gstatic.com",
        crossOrigin: "anonymous",
      },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Playfair+Display:wght@500;600;700&family=Poppins:wght@300;400;500;600&family=Great+Vibes&display=swap",
      },
      { rel: "icon", type: "image/png", href: "/favicon.png" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "var s=null;try{s=localStorage.getItem('theme')}catch(e){};var m=false;try{m=window.matchMedia('(prefers-color-scheme: dark)').matches}catch(e){};var t=s==='dark'||s==='light'?s:(m?'dark':'light');var r=document.documentElement;r.classList.toggle('dark',t==='dark');r.dataset.theme=t;r.style.colorScheme=t",
          }}
        />
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  });

  useEffect(() => {
    if (getActiveTenantSlug() === "lush-beauty-salon") return;
    void apiRequest<{ data: { name?: string | null } }>("/api/public/settings")
      .then(({ data }) => {
        if (data?.name) document.title = `${data.name} | Beauty Salon`;
      })
      .catch(() => undefined);
  }, [pathname]);

  const isAdminRoute = pathname.startsWith("/admin");

  return (
    <BookingAssistantProvider>
      <QueryClientProvider client={queryClient}>
        <SelectedBranchProvider>
          {!isAdminRoute && <Header />}

          <main>
            <Outlet />
          </main>

          {!isAdminRoute && <Footer />}
          {!isAdminRoute && <StickyCTA />}
          {!isAdminRoute && <BookingAssistantWidget />}
        </SelectedBranchProvider>
      </QueryClientProvider>
    </BookingAssistantProvider>
  );
}
