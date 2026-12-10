import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";
import { SalonLoader } from "@/shared/components/SalonLoader";

export const getRouter = () => {
  const queryClient = new QueryClient();

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    defaultPreloadStaleTime: 0,
    defaultPendingComponent: () => (
      <SalonLoader variant="screen" message="Preparing your salon experience" />
    ),
    defaultPendingMs: 250,
    defaultPendingMinMs: 350,
  });

  return router;
};
