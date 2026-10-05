/**
 * Cloudinary profile photos.
 * Secrets stay server-side. When env is missing, upload returns a data-URL
 * initials placeholder path handled by the API (demo mode).
 */

export function isCloudinaryConfigured(): boolean {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );
}

export function cloudinaryConfig() {
  return {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
    folder: process.env.CLOUDINARY_FOLDER || 'sarki-mudi-academy/profiles',
  };
}

/** Build a transform URL for ~400px square, compressed */
export function profileImageUrl(publicId: string, version?: string | number): string {
  const { cloudName } = cloudinaryConfig();
  if (!cloudName || !publicId) return '';
  const v = version ? `/v${version}` : '';
  // c_fill,w_400,h_400,q_auto:eco,f_auto — target small final size
  return `https://res.cloudinary.com/${cloudName}/image/upload/c_fill,w_400,h_400,g_face,q_auto:eco,f_jpg${v}/${publicId}`;
}
