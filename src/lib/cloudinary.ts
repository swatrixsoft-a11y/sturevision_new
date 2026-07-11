import { v2 as cloudinary } from "cloudinary";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

interface UploadResult {
  publicId: string;
  resourceType: string;
  format: string;
}

// Uploads with type "authenticated" — the resulting asset has no public
// URL; access is only possible via a freshly signed, short-lived download
// link (see getSignedDownloadUrl below). This is what keeps paid notes
// from being reachable just by guessing/sharing a Cloudinary URL.
export function uploadNotePdf(buffer: Buffer, filename: string): Promise<UploadResult> {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        resource_type: "raw",
        type: "authenticated",
        folder: "notes",
        public_id: filename.replace(/\.pdf$/i, ""),
        format: "pdf",
      },
      (error, result) => {
        if (error || !result) return reject(error || new Error("Cloudinary upload failed"));
        resolve({
          publicId: result.public_id,
          resourceType: result.resource_type,
          format: result.format,
        });
      }
    );
    stream.end(buffer);
  });
}

export function getSignedDownloadUrl(publicId: string, expirySeconds = 300): string {
  return cloudinary.utils.private_download_url(publicId, "pdf", {
    resource_type: "raw",
    type: "authenticated",
    expires_at: Math.floor(Date.now() / 1000) + expirySeconds,
  });
}

export async function deleteNotePdf(publicId: string, resourceType = "raw"): Promise<void> {
  await cloudinary.uploader.destroy(publicId, {
    resource_type: resourceType,
    type: "authenticated",
  });
}
