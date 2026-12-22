import { useQuery } from "@tanstack/react-query";
import { fetchPublicBranches, PUBLIC_BRANCHES_QUERY_KEY } from "@/features/salon/api/public-branches";
import { useSelectedBranch } from "@/features/salon/model/SelectedBranchProvider";
import { useSalonBranding } from "@/features/salon/model/useSalonBranding";
import { apiRequest, PUBLIC_DATA_REFRESH_MS } from "@/infrastructure/api/client";

export function useBranchStaff() {
  const { selectedBranchId } = useSelectedBranch();
  const branding = useSalonBranding();
  const branchesQuery = useQuery({
    queryKey: [...PUBLIC_BRANCHES_QUERY_KEY, branding.tenantSlug],
    queryFn: fetchPublicBranches,
    refetchInterval: PUBLIC_DATA_REFRESH_MS,
  });
  const staffQuery = useQuery({
    queryKey: ["public-branch-staff", branding.tenantSlug],
    queryFn: async () => {
      const { data } = await apiRequest<{
        data: { id: string; branch_id: string; name: string; title: string; image_url: string | null; sort_order: number }[];
      }>("/api/public/staff");
      return data;
    },
    refetchInterval: PUBLIC_DATA_REFRESH_MS,
  });
  const branches = branchesQuery.data ?? [];
  const selectedBranch =
    branches.find((branch) => branch.id === selectedBranchId) ?? branches[0] ?? null;
  const staff = (staffQuery.data ?? []).filter((member) => member.branch_id === selectedBranch?.id);

  return { staff, selectedBranch, salonName: branding.salonName };
}
