import { v2 as cloudinary } from "cloudinary";
import { HttpError } from "@/lib/http";

const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
const apiKey = process.env.CLOUDINARY_API_KEY;
const apiSecret = process.env.CLOUDINARY_API_SECRET;

if (cloudName && apiKey && apiSecret) {
  cloudinary.config({ cloud_name: cloudName, api_key: apiKey, api_secret: apiSecret });
}

export async function uploadQuestionImage(file: File): Promise<string> {
  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error("Cloudinary credentials are not configured.");
  }
  const allowedTypes = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
  if (!allowedTypes.has(file.type) || file.size === 0 || file.size > 8 * 1024 * 1024) {
    throw new HttpError("File harus berupa gambar dengan ukuran maksimal 8 MiB.", 400);
  }
  const bytes = Buffer.from(await file.arrayBuffer());
  const dataUri = `data:${file.type};base64,${bytes.toString("base64")}`;
  const uploaded = await cloudinary.uploader.upload(dataUri, {
    folder: "exam-system/questions",
    resource_type: "image",
  });
  return uploaded.secure_url;
}

export function validateMediaUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new HttpError("URL media tidak valid.", 400);
  }
  if (url.protocol !== "https:") {
    throw new HttpError("URL media harus menggunakan HTTPS.", 400);
  }
  return url.toString();
}
