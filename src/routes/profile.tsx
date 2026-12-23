import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, CheckCircle2, ImagePlus, UserRound } from "lucide-react";
import { apiRequest } from "@/infrastructure/api/client";
import { supabase } from "@/infrastructure/supabase/client";

type Profile = { id: string; name: string; phone: string; email: string; avatarUrl: string };

export const Route = createFileRoute("/profile")({
  ssr: false,
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) {
      throw redirect({ to: "/customer-login", search: { mode: "signin" } });
    }
    return { userId: data.user.id };
  },
  head: () => ({
    meta: [{ title: "My Profile | Lush Beauty Salon" }, { name: "robots", content: "noindex" }],
  }),
  component: CustomerProfilePage,
});

function CustomerProfilePage() {
  const { userId } = Route.useRouteContext();
  const queryClient = useQueryClient();
  const profileQuery = useQuery({
    queryKey: ["customer-profile", userId],
    queryFn: async () => (await apiRequest<{ data: Profile }>("/api/customer/profile")).data,
  });
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [notice, setNotice] = useState("");
  useEffect(() => {
    if (profileQuery.data) {
      setName(profileQuery.data.name);
      setPhone(profileQuery.data.phone);
      setAvatarUrl(profileQuery.data.avatarUrl ?? "");
    }
  }, [profileQuery.data]);
  const save = useMutation({
    mutationFn: () =>
      apiRequest<{ data: Profile }>("/api/customer/profile", {
        method: "PUT",
        body: JSON.stringify({ name: name.trim(), phone: phone.trim(), avatarUrl }),
      }),
    onSuccess: async ({ data }) => {
      setNotice("Your profile has been updated.");
      await queryClient.setQueryData(["customer-profile", userId], data);
      await queryClient.invalidateQueries({ queryKey: ["customer-profile", userId] });
    },
    onError: (error) => setNotice((error as Error).message),
  });

  async function uploadAvatar(file?: File) {
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      setNotice("Choose a PNG, JPG, or WEBP image.");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setNotice("Profile image must be 8 MB or smaller.");
      return;
    }
    setUploading(true);
    setNotice("");
    try {
      const { data: signed } = await apiRequest<{
        data: { path: string; token: string; publicUrl: string };
      }>("/api/customer/profile/avatar-upload", {
        method: "POST",
        body: JSON.stringify({ contentType: file.type }),
      });
      const { error } = await supabase.storage
        .from("salon-media")
        .uploadToSignedUrl(signed.path, signed.token, file, { contentType: file.type });
      if (error) throw error;
      setAvatarUrl(signed.publicUrl);
      setNotice("Photo uploaded. Save profile to apply it to your account.");
    } catch (cause) {
      setNotice((cause as Error).message || "Could not upload profile photo.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <section className="mx-auto min-h-[65vh] max-w-2xl page-shell py-12 md:py-16">
      <Link
        to="/my-bookings"
        className="mb-6 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden /> Back to my bookings
      </Link>
      <div className="rounded-2xl border border-border bg-card p-6 shadow-sm md:p-8">
        <div className="mb-6 flex items-center gap-4">
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt="Your profile"
              className="size-16 rounded-full border border-border object-cover"
            />
          ) : (
            <div className="grid size-16 place-items-center rounded-full bg-primary/10 text-primary">
              <UserRound className="size-7" aria-hidden />
            </div>
          )}
          <div>
            <p className="font-script text-3xl text-primary">Your account</p>
            <h1 className="text-2xl font-semibold">Profile settings</h1>
          </div>
        </div>
        {profileQuery.isPending ? (
          <p className="text-sm text-muted-foreground">Loading your profile…</p>
        ) : profileQuery.isError ? (
          <p role="alert" className="text-sm text-destructive">
            Could not load your profile: {profileQuery.error.message}
          </p>
        ) : (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              setNotice("");
              save.mutate();
            }}
            className="space-y-4"
          >
            <label className="block text-sm font-medium">
              Profile photo
              <span className="mt-2 flex flex-wrap items-center gap-3">
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="sr-only"
                  aria-label="Choose profile photo"
                  disabled={uploading}
                  onChange={(event) => {
                    void uploadAvatar(event.target.files?.[0]);
                    event.currentTarget.value = "";
                  }}
                />
                <span className="inline-flex min-h-10 items-center gap-2 rounded-full border border-border px-4">
                  <ImagePlus className="size-4" aria-hidden />
                  {uploading ? "Uploading…" : avatarUrl ? "Change photo" : "Upload photo"}
                </span>
                {avatarUrl && (
                  <button
                    type="button"
                    className="text-sm text-destructive"
                    onClick={() => setAvatarUrl("")}
                  >
                    Remove
                  </button>
                )}
              </span>
              <span className="mt-1 block text-xs text-muted-foreground">
                PNG, JPG, or WEBP · up to 8 MB
              </span>
            </label>
            <label className="block text-sm font-medium">
              Full name
              <input
                required
                minLength={2}
                maxLength={120}
                autoComplete="name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                className="mt-1 min-h-11 w-full rounded-xl border border-border bg-background px-4"
              />
            </label>
            <label className="block text-sm font-medium">
              Email
              <input
                value={profileQuery.data.email}
                readOnly
                disabled
                className="mt-1 min-h-11 w-full rounded-xl border border-border bg-muted px-4 text-muted-foreground"
              />
              <span className="mt-1 block text-xs text-muted-foreground">
                Email is tied to your sign-in. Contact the salon if it needs to change.
              </span>
            </label>
            <label className="block text-sm font-medium">
              Phone number
              <input
                type="tel"
                autoComplete="tel"
                inputMode="tel"
                maxLength={40}
                placeholder="03001234567 or +923001234567"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                className="mt-1 min-h-11 w-full rounded-xl border border-border bg-background px-4"
              />
            </label>
            {notice && (
              <p
                role="status"
                className={`text-sm ${save.isError ? "text-destructive" : "text-primary"}`}
              >
                {!save.isError && !uploading && (
                  <CheckCircle2 className="mr-1 inline size-4" aria-hidden />
                )}
                {notice}
              </p>
            )}
            <button
              type="submit"
              disabled={save.isPending}
              className="min-h-11 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground disabled:opacity-60"
            >
              {save.isPending ? "Saving…" : "Save profile"}
            </button>
          </form>
        )}
      </div>
    </section>
  );
}
