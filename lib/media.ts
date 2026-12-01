// Browser-side: uploads one image through our /api/media proxy and returns its Cloudinary url and public id
import { cloudinaryPublicId } from "@/lib/host/mappers";

export async function uploadImage(file: File): Promise<{ url: string; publicId: string }> {
  const body = new FormData();
  body.append("images", file);
  const res = await fetch("/api/media", { method: "POST", body });
  const json = await res.json().catch(() => null);
  const url: string | undefined = json?.data?.uploadedImages?.[0]?.url;
  const publicId = url && cloudinaryPublicId(url);
  if (!res.ok || !url || !publicId) throw new Error(json?.message || "Upload failed");
  return { url, publicId };
}
