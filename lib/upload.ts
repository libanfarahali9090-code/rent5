import { BLUR_H, BLUR_W, blurCode } from "@/lib/blur";
import { browser } from "@/lib/supabase-browser";

// Resize in the browser to save storage space; this also strips location metadata from photos
export async function upload(file: File, userId: string) {
  const img = await createImageBitmap(file);
  const k = Math.min(1, 1400 / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = img.width * k; c.height = img.height * k;
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  const blob = await new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("Could not read photo"))), "image/jpeg", 0.78));
  const bucket = browser().storage.from("photos");
  const small = document.createElement("canvas");
  small.width = BLUR_W; small.height = BLUR_H;
  const px = small.getContext("2d")!;
  px.drawImage(c, 0, 0, BLUR_W, BLUR_H);
  const path = `${userId}/${crypto.randomUUID()}-b${blurCode(px.getImageData(0, 0, BLUR_W, BLUR_H).data)}.jpg`;
  const { error } = await bucket.upload(path, blob, { contentType: "image/jpeg", cacheControl: "31536000" });
  if (error) throw error;
  return bucket.getPublicUrl(path).data.publicUrl;
}
