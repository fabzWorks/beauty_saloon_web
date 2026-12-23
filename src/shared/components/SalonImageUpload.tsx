import { useRef, useState } from "react";
import { ImagePlus } from "lucide-react";
import { supabase } from "@/infrastructure/supabase/client";
import { apiRequest } from "@/infrastructure/api/client";

type Props = {
  tenantSlug: string;
  folder:
    | "branding"
    | "services"
    | "staff"
    | "packages"
    | "events"
    | "gallery"
    | "tour"
    | "bookings"
    | "offers";
  value: string;
  onChange: (url: string) => void;
  label: string;
};

export function SalonImageUpload({ tenantSlug, folder, value, onChange, label }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  async function upload(file?: File) {
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/webp", "image/gif"].includes(file.type)) {
      setError("Choose a PNG, JPG, WEBP, or GIF image.");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setError("Image must be 8 MB or smaller.");
      return;
    }
    setUploading(true);
    setError("");
    try {
      const { data: signed } = await apiRequest<{ data: { path: string; token: string } }>(
        "/api/admin/media/sign-upload",
        {
          method: "POST",
          body: JSON.stringify({ folder, contentType: file.type }),
        },
      );
      const { error: uploadError } = await supabase.storage
        .from("salon-media")
        .uploadToSignedUrl(signed.path, signed.token, file, {
          contentType: file.type,
          cacheControl: "3600",
        });
      if (uploadError) throw uploadError;
      const { data } = supabase.storage.from("salon-media").getPublicUrl(signed.path);
      onChange(data.publicUrl);
    } catch (cause) {
      const message = (cause as Error).message || "Image upload failed.";
      setError(
        /SUPABASE_SERVICE_ROLE_KEY is required/i.test(message)
          ? "Add SUPABASE_SERVICE_ROLE_KEY to backend/.env and restart the backend to enable secure image uploads."
          : /bucket not found/i.test(message)
            ? "Salon media bucket is missing. Run backend/sql/tenant_media.sql in the Supabase SQL Editor."
            : /row-level security policy/i.test(message)
              ? "Signed image upload was rejected. Confirm the salon-media bucket exists and rerun backend/sql/tenant_media.sql."
              : message,
      );
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className="space-y-2">
      <span className="block text-sm font-medium text-[#29483D]">{label}</span>
      <div className="flex flex-wrap items-center gap-3">
        {value && (
          <img
            src={value}
            alt={`${label} preview`}
            className="size-16 rounded-xl border border-[#DDE4DD] bg-white object-cover"
          />
        )}
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="inline-flex min-h-10 items-center gap-2 rounded-full border border-[#DDE4DD] px-4 text-sm disabled:opacity-60"
        >
          <ImagePlus className="size-4" />{" "}
          {uploading ? "Uploading…" : value ? "Replace image" : "Upload image"}
        </button>
        {value && (
          <button type="button" onClick={() => onChange("")} className="text-sm text-red-600">
            Remove
          </button>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        className="hidden"
        onChange={(event) => void upload(event.target.files?.[0])}
      />
      {error && (
        <p role="alert" className="text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
