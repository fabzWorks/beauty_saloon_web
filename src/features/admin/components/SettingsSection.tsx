import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Save,
  Building2,
  Phone,
  MapPin,
  Globe,
  CheckCircle2,
  XCircle,
  ChevronDown,
  UserRound,
  Upload,
} from "lucide-react";

import { supabase } from "@/infrastructure/supabase/client";
import { apiRequest, getActiveTenantSlug } from "@/infrastructure/api/client";
import type { Json, Tables } from "@/infrastructure/supabase/types";
import { useSelectedBranch } from "@/features/salon/model/SelectedBranchProvider";
import { SalonLoader } from "@/shared/components/SalonLoader";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";

type GlobalSettings = {
  name: string;
  logo_url: string;
  owner: string;
  social: {
    instagram: string;
    facebook: string;
    tiktok: string;
  };
};

type BranchSettings = {
  address: string;
  phone: string;
  phone_href: string;
  whatsapp: string;
  email: string;
  hours: string;
  map_directions: string;
  map_embed: string;
};

type SaveFeedback = {
  success: boolean;
  message: string;
};

const DEFAULT_GLOBAL_SETTINGS: GlobalSettings = {
  name: "Lush Beauty Salon",
  logo_url: "",
  owner: "Hira Azhar",
  social: {
    instagram: "https://www.instagram.com/lushsalonofficial/",
    facebook: "https://facebook.com/lushbeautyrawalpindi",
    tiktok: "https://tiktok.com/@lushbeauty_rwp",
  },
};

const DEFAULT_BRANCH_SETTINGS: BranchSettings = {
  address: "",
  phone: "",
  phone_href: "",
  whatsapp: "",
  email: "",
  hours: "Daily 10:00 AM – 7:00 PM",
  map_directions: "",
  map_embed: "",
};

const inputClass =
  "w-full rounded-xl border border-[#DDE4DD] bg-white px-3 py-2.5 text-sm text-[#26352F] outline-none transition focus:border-[#9A8B70] focus:ring-2 focus:ring-[#9A8B70]/10";

function Field({
  label,
  value,
  onChange,
  type = "text",
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  placeholder?: string;
}) {
  return (
    <label className="block space-y-2">
      <span className="text-sm font-medium text-[#29483D]">{label}</span>
      <input
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className={inputClass}
      />
    </label>
  );
}

function SectionCard({
  title,
  description,
  icon,
  children,
}: {
  title: string;
  description: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-2xl border border-[#E9EDE8] bg-white shadow-sm">
      <div className="flex items-center gap-3 border-b border-[#EEF0EC] p-5">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EAF0EB] text-[#29483D]">
          {icon}
        </div>
        <div>
          <h3 className="font-semibold text-[#29483D]">{title}</h3>
          <p className="mt-1 text-xs text-[#89938C]">{description}</p>
        </div>
      </div>

      <div className="grid gap-4 p-5 sm:grid-cols-2">{children}</div>
    </section>
  );
}

export function SettingsSection() {
  const queryClient = useQueryClient();
  const tenantSlug = getActiveTenantSlug();
  const { selectedBranchId: sharedBranchId, selectBranch } = useSelectedBranch();

  const [selectedBranchId, setSelectedBranchId] = useState("");
  const [globalForm, setGlobalForm] = useState<GlobalSettings>(DEFAULT_GLOBAL_SETTINGS);
  const [branchForm, setBranchForm] = useState<BranchSettings>(DEFAULT_BRANCH_SETTINGS);
  const [saveFeedback, setSaveFeedback] = useState<SaveFeedback | null>(null);
  const [profileFeedback, setProfileFeedback] = useState<SaveFeedback | null>(null);
  const [profileForm, setProfileForm] = useState({ name: "", email: "" });
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [logoFeedback, setLogoFeedback] = useState<SaveFeedback | null>(null);

  const profileQuery = useQuery({
    queryKey: ["admin-account-profile"],
    queryFn: async () => {
      const { data, error } = await supabase.auth.getUser();
      if (error) throw error;
      return data.user;
    },
  });

  useEffect(() => {
    const user = profileQuery.data;
    if (!user) return;
    const name = [user.user_metadata["full_name"], user.user_metadata["name"]].find(
      (value): value is string => typeof value === "string",
    );
    setProfileForm({ name: name ?? "", email: user.email ?? "" });
  }, [profileQuery.data]);

  const profileMutation = useMutation({
    mutationFn: async () => {
      if (!profileForm.name.trim()) throw new Error("Enter your display name.");
      if (!profileForm.email.trim()) throw new Error("Enter a valid email address.");
      const user = profileQuery.data;
      const nextEmail = profileForm.email.trim();
      const emailChanged = nextEmail !== user?.email;
      const { error } = await supabase.auth.updateUser({
        ...(emailChanged ? { email: nextEmail } : {}),
        data: { ...user?.user_metadata, full_name: profileForm.name.trim() },
      });
      if (error) throw error;
      return emailChanged;
    },
    onSuccess: async (emailChanged) => {
      await queryClient.invalidateQueries({ queryKey: ["admin-account-profile"] });
      setProfileFeedback({
        success: true,
        message: emailChanged
          ? "Your profile was saved. Check your inbox to confirm the new email address."
          : "Your account profile was updated successfully.",
      });
    },
    onError: (error) => setProfileFeedback({ success: false, message: error.message }),
  });

  // Load all branches
  const {
    data: branches = [],
    isLoading: branchesLoading,
    error: branchesError,
  } = useQuery({
    queryKey: ["admin-settings-branches"],
    queryFn: async () => {
      const {data} = await apiRequest<{data: Tables<"branches">[]}>('/api/admin/branches');
      return data;
    },
  });

  // Load common salon settings
  const {
    data: settingsData,
    isLoading: settingsLoading,
    error: settingsError,
  } = useQuery({
    queryKey: ["admin-salon-settings"],
    queryFn: async () => {
      const {data} = await apiRequest<{data: {settings: Json} | null}>('/api/admin/settings');
      return data?.settings;
    },
  });

  // Select first branch automatically
  useEffect(() => {
    const branch =
      branches.find((item) => item.id === sharedBranchId) ??
      branches.find((item) => item.id === selectedBranchId) ??
      branches[0];
    if (!branch) return;
    if (branch.id !== selectedBranchId) setSelectedBranchId(branch.id);
    if (branch.id !== sharedBranchId) selectBranch(branch.id);
  }, [branches, selectedBranchId, sharedBranchId, selectBranch]);

  // Load common settings into form
  useEffect(() => {
    if (settingsData && typeof settingsData === "object" && !Array.isArray(settingsData)) {
      const settings = settingsData as Partial<GlobalSettings>;

      setGlobalForm({
        ...DEFAULT_GLOBAL_SETTINGS,
        ...settings,
        social: {
          ...DEFAULT_GLOBAL_SETTINGS.social,
          ...(settings.social ?? {}),
        },
      });
    }
  }, [settingsData]);

  // Load selected branch settings
  useEffect(() => {
    const branch = branches.find((item) => item.id === selectedBranchId);

    if (!branch) return;

    setBranchForm({
      address: branch.address ?? "",
      phone: branch.phone ?? "",
      phone_href: branch.phone_href ?? "",
      whatsapp: branch.whatsapp ?? "",
      email: branch.email ?? "",
      hours: branch.hours ?? "Daily 10:00 AM – 7:00 PM",
      map_directions: branch.map_directions ?? "",
      map_embed: branch.map_embed ?? "",
    });

    setSaveFeedback(null);
  }, [branches, selectedBranchId]);

  const updateGlobal = (key: "name" | "owner" | "logo_url", value: string) => {
    setSaveFeedback(null);
      setGlobalForm((prev) => ({ ...prev, [key]: value }));
  };

  const uploadSalonLogo = async (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setLogoFeedback({ success: false, message: "Choose an image file for the salon logo." });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setLogoFeedback({ success: false, message: "Salon logo image must be 5 MB or smaller." });
      return;
    }
    setUploadingLogo(true);
    setLogoFeedback(null);
    try {
      const extension = file.name.split(".").pop()?.toLowerCase() || "png";
      const path = `${tenantSlug}/logo.${extension}`;
      const { error } = await supabase.storage
        .from("salon-branding")
        .upload(path, file, { upsert: true, contentType: file.type, cacheControl: "3600" });
      if (error) throw error;
      const { data } = supabase.storage.from("salon-branding").getPublicUrl(path);
      updateGlobal("logo_url", `${data.publicUrl}?v=${Date.now()}`);
      setLogoFeedback({ success: true, message: "Logo uploaded. Click Save Changes to publish it on your website." });
    } catch (error) {
      setLogoFeedback({ success: false, message: (error as Error).message || "Logo upload failed." });
    } finally {
      setUploadingLogo(false);
    }
  };

  const updateSocial = (key: keyof GlobalSettings["social"], value: string) => {
    setSaveFeedback(null);
    setGlobalForm((prev) => ({
      ...prev,
      social: {
        ...prev.social,
        [key]: value,
      },
    }));
  };

  const updateBranch = (key: keyof BranchSettings, value: string) => {
    setSaveFeedback(null);
    setBranchForm((prev) => ({ ...prev, [key]: value }));
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      // Save branch details when a branch exists. New salon owners can still
      // publish their name and logo before creating their first branch.
      if (selectedBranchId) await apiRequest(`/api/admin/branches/${encodeURIComponent(selectedBranchId)}`, {method: 'PATCH', body: JSON.stringify({
          address: branchForm.address,
          phone: branchForm.phone,
          phone_href: branchForm.phone_href,
          whatsapp: branchForm.whatsapp,
          email: branchForm.email,
          hours: branchForm.hours,
          map_directions: branchForm.map_directions,
          map_embed: branchForm.map_embed,
        })});

      // Save common salon information
      const currentSettings =
        settingsData && typeof settingsData === "object" && !Array.isArray(settingsData)
          ? (settingsData as Record<string, Json>)
          : {};
      await apiRequest('/api/admin/settings', {method: 'PUT', body: JSON.stringify({...currentSettings, ...globalForm})});
    },

    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["admin-settings-branches"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["admin-branches"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["public-branches"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["admin-salon-settings"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["public-salon-settings"],
        }),
      ]);

      setSaveFeedback({
        success: true,
        message: "Your salon and branch settings have been saved successfully.",
      });
    },
    onError: (error) => {
      setSaveFeedback({
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "The server could not save your settings. Please try again.",
      });
    },
  });

  if (branchesLoading || settingsLoading) {
    return <SalonLoader message="Loading salon settings" />;
  }

  if (branchesError || settingsError) {
    return (
      <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-5 text-sm text-destructive">
        Could not load settings: {(branchesError || (settingsError as Error))?.message}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1400px] space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-medium text-[#9A8B70]">Administration</p>
          <h2 className="mt-1 text-3xl font-semibold tracking-tight text-[#29483D]">
            Salon Settings
          </h2>
          <p className="mt-2 text-sm text-[#89938C]">
            Manage common salon information and individual branch settings.
          </p>
        </div>

        <button
          type="button"
          onClick={() => saveMutation.mutate()}
          disabled={saveMutation.isPending}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#29483D] px-5 text-sm font-medium text-white transition hover:bg-[#203C32] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saveMutation.isPending ? (
            <SalonLoader variant="inline" message="Saving salon settings" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          {saveMutation.isPending ? "Saving..." : "Save Changes"}
        </button>
      </div>

      <Dialog open={saveFeedback !== null} onOpenChange={(open) => !open && setSaveFeedback(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader className="items-center text-center">
            {saveFeedback?.success ? (
              <CheckCircle2 className="h-12 w-12 text-green-600" />
            ) : (
              <XCircle className="h-12 w-12 text-destructive" />
            )}
            <DialogTitle>
              {saveFeedback?.success ? "Settings saved" : "Could not save settings"}
            </DialogTitle>
            <DialogDescription>{saveFeedback?.message}</DialogDescription>
          </DialogHeader>
          <button
            type="button"
            onClick={() => setSaveFeedback(null)}
            className="mt-2 w-full rounded-xl bg-[#29483D] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#203C32]"
          >
            {saveFeedback?.success ? "Done" : "Close"}
          </button>
        </DialogContent>
      </Dialog>

      {branches.length === 0 ? (
        <div className="rounded-xl border border-[#E9EDE8] bg-white p-4 text-sm text-[#89938C]">
          Add a branch from the Branches section to set its contact and location details. You can publish salon branding now.
        </div>
      ) : <>
      {/* Branch selector */}
      <section className="rounded-2xl border border-[#E9EDE8] bg-white p-5 shadow-sm">
        <div className="mb-3 flex items-center gap-2">
          <Building2 className="h-5 w-5 text-[#29483D]" />
          <h3 className="font-semibold text-[#29483D]">Select Branch</h3>
        </div>

        <div className="relative">
          <select
            value={selectedBranchId}
            onChange={(e) => {
              setSelectedBranchId(e.target.value);
              selectBranch(e.target.value);
            }}
            className={`${inputClass} appearance-none pr-10`}
          >
            {branches.map((branch) => (
              <option key={branch.id} value={branch.id}>
                {branch.name}
                {!branch.is_active ? " (Inactive)" : ""}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#89938C]" />
        </div>

        <p className="mt-2 text-xs text-[#89938C]">
          Changes below will apply only to the selected branch.
        </p>
      </section>
      </>}

      {/* Common salon information */}
      <SectionCard
        title="Salon Information"
        description="These details are common to all branches."
        icon={<Building2 className="h-5 w-5" />}
      >
        <Field
          label="Salon Name"
          value={globalForm.name}
          onChange={(v) => updateGlobal("name", v)}
        />
        <div className="space-y-2 sm:col-span-2">
          <span className="block text-sm font-medium text-[#29483D]">Salon Logo</span>
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex h-20 w-36 items-center justify-center rounded-xl border border-[#E5E9E4] bg-white p-2">
              {globalForm.logo_url ? (
                <img src={globalForm.logo_url} alt="Salon logo preview" className="max-h-full max-w-full object-contain" />
              ) : (
                <span className="text-xs text-[#89938C]">Current default logo</span>
              )}
            </div>
            <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full border border-[#DDE3DC] px-4 text-sm font-medium text-[#29483D] hover:bg-[#F5F7F4]">
              <Upload className="size-4" />
              {uploadingLogo ? "Uploading…" : "Upload logo"}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                disabled={uploadingLogo}
                className="sr-only"
                onChange={(event) => {
                  void uploadSalonLogo(event.target.files?.[0]);
                  event.currentTarget.value = "";
                }}
              />
            </label>
          </div>
          {logoFeedback && (
            <p role="status" className={`text-xs ${logoFeedback.success ? "text-emerald-700" : "text-red-600"}`}>
              {logoFeedback.message}
            </p>
          )}
        </div>
        <Field
          label="Owner Name"
          value={globalForm.owner}
          onChange={(v) => updateGlobal("owner", v)}
        />
      </SectionCard>

      {branches.length > 0 && <>
      {/* Selected branch contact details */}
      <SectionCard
        title="Branch Contact Information"
        description="Contact details for the selected branch."
        icon={<Phone className="h-5 w-5" />}
      >
        <Field
          label="Phone Number"
          value={branchForm.phone}
          onChange={(v) => updateBranch("phone", v)}
        />
        <Field
          label="Phone Link"
          value={branchForm.phone_href}
          onChange={(v) => updateBranch("phone_href", v)}
          placeholder="tel:+923001234567"
        />
        <Field
          label="WhatsApp Number (country code)"
          value={branchForm.whatsapp}
          onChange={(v) => updateBranch("whatsapp", v)}
          placeholder="923001234567"
        />
        <Field
          label="Email Address"
          type="email"
          value={branchForm.email}
          onChange={(v) => updateBranch("email", v)}
        />
        <div className="sm:col-span-2">
          <label className="block space-y-2">
            <span className="text-sm font-medium text-[#29483D]">Full Address</span>
            <textarea
              rows={3}
              value={branchForm.address}
              onChange={(e) => updateBranch("address", e.target.value)}
              className={inputClass}
            />
          </label>
        </div>
      </SectionCard>

      {/* Branch location and timing */}
      <SectionCard
        title="Location & Timing"
        description="Map links and opening hours for this branch."
        icon={<MapPin className="h-5 w-5" />}
      >
        <Field
          label="Opening Hours"
          value={branchForm.hours}
          onChange={(v) => updateBranch("hours", v)}
        />
        <Field
          label="Google Maps Directions URL"
          value={branchForm.map_directions}
          onChange={(v) => updateBranch("map_directions", v)}
        />
        <div className="sm:col-span-2">
          <Field
            label="Google Maps Embed URL"
            value={branchForm.map_embed}
            onChange={(v) => updateBranch("map_embed", v)}
          />
        </div>
      </SectionCard>
      </>}

      {/* Common social media */}
      <SectionCard
        title="Social Media"
        description="These social links are common to all branches."
        icon={<Globe className="h-5 w-5" />}
      >
        <Field
          label="Instagram URL"
          value={globalForm.social.instagram}
          onChange={(v) => updateSocial("instagram", v)}
        />
        <Field
          label="Facebook URL"
          value={globalForm.social.facebook}
          onChange={(v) => updateSocial("facebook", v)}
        />
        <Field
          label="TikTok URL"
          value={globalForm.social.tiktok}
          onChange={(v) => updateSocial("tiktok", v)}
        />
      </SectionCard>

      <section className="overflow-hidden rounded-2xl border border-[#E9EDE8] bg-white shadow-sm">
        <div className="flex items-center gap-3 border-b border-[#EEF0EC] p-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EAF0EB] text-[#29483D]">
            <UserRound className="size-5" />
          </div>
          <div>
            <h3 className="font-semibold text-[#29483D]">Your Account</h3>
            <p className="mt-1 text-xs text-[#89938C]">
              Update the name and email for the signed-in admin account.
            </p>
          </div>
        </div>
        <form
          className="grid gap-4 p-5 sm:grid-cols-2"
          onSubmit={(event) => {
            event.preventDefault();
            profileMutation.mutate();
          }}
        >
          <Field
            label="Display Name"
            value={profileForm.name}
            onChange={(name) => setProfileForm((current) => ({ ...current, name }))}
          />
          <Field
            label="Account Email"
            type="email"
            value={profileForm.email}
            onChange={(email) => setProfileForm((current) => ({ ...current, email }))}
          />
          {profileQuery.isError && (
            <p role="alert" className="text-sm text-red-700 sm:col-span-2">
              Could not load account: {profileQuery.error.message}
            </p>
          )}
          <div className="flex justify-end sm:col-span-2">
            <button
              type="submit"
              disabled={profileMutation.isPending || profileQuery.isLoading}
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#29483D] px-5 text-sm font-medium text-white disabled:opacity-60"
            >
              {profileMutation.isPending ? (
                <SalonLoader variant="inline" message="Updating account" />
              ) : (
                <Save className="size-4" />
              )}
              {profileMutation.isPending ? "Saving profile…" : "Save Account"}
            </button>
          </div>
        </form>
      </section>

      <Dialog
        open={profileFeedback !== null}
        onOpenChange={(open) => !open && setProfileFeedback(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader className="items-center text-center">
            {profileFeedback?.success ? (
              <CheckCircle2 className="h-12 w-12 text-green-600" />
            ) : (
              <XCircle className="h-12 w-12 text-destructive" />
            )}
            <DialogTitle>
              {profileFeedback?.success ? "Account updated" : "Could not update account"}
            </DialogTitle>
            <DialogDescription>{profileFeedback?.message}</DialogDescription>
          </DialogHeader>
          <button
            type="button"
            onClick={() => setProfileFeedback(null)}
            className="mt-2 w-full rounded-xl bg-[#29483D] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#203C32]"
          >
            Done
          </button>
        </DialogContent>
      </Dialog>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => saveMutation.mutate()}
          disabled={saveMutation.isPending}
          className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#29483D] px-5 text-sm font-medium text-white transition hover:bg-[#203C32] disabled:opacity-60"
        >
          {saveMutation.isPending ? (
            <SalonLoader variant="inline" message="Saving salon settings" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          {saveMutation.isPending ? "Saving..." : "Save Changes"}
        </button>
      </div>
    </div>
  );
}
