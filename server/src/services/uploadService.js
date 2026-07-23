import fs from "node:fs/promises";
import cloudinary from "../config/cloudinary.js";
import env from "../config/env.js";

/**
 * Upload a locally-staged file (from multer) to Cloudinary, then remove
 * the local copy. Returns the Cloudinary URL + public_id.
 */
export async function uploadToCloudinary(localPath, folder = "viatrip") {
  if (!env.cloudinary.cloudName) {
    // Fallback so local dev works without Cloudinary creds. The file stays in
    // server/uploads and is served statically; we return an ABSOLUTE URL to
    // this server so the frontend (a different port) can load it.
    const filename = localPath.split(/[\\/]/).pop();
    return { url: `${env.serverUrl}/uploads/${filename}`, publicId: null };
  }
  try {
    const res = await cloudinary.uploader.upload(localPath, {
      folder,
      resource_type: "image",
      overwrite: false,
    });
    return { url: res.secure_url, publicId: res.public_id };
  } finally {
    fs.unlink(localPath).catch(() => {});
  }
}

export async function deleteFromCloudinary(publicId) {
  if (!publicId || !env.cloudinary.cloudName) return;
  try {
    await cloudinary.uploader.destroy(publicId);
  } catch (err) {
    console.warn("[cloudinary] destroy failed:", err.message);
  }
}
