/**
 * Shared helpers for the Books (PDF library) feature.
 */

/** Max uploadable PDF size (25 MB). Note: serverless platforms such as Vercel
 * cap request bodies around 4.5 MB — for bigger books on production, use the
 * externalUrl option or a blob storage provider. */
export const MAX_PDF_SIZE = 25 * 1024 * 1024;

/** Max cover image size (5 MB), aligned with the generic /api/upload route. */
export const MAX_COVER_SIZE = 5 * 1024 * 1024;

export function formatFileSize(bytes: number): string {
  if (!bytes || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / Math.pow(1024, i);
  return `${value >= 10 || i === 0 ? Math.round(value) : value.toFixed(1)} ${units[i]}`;
}

/** Allowed MIME types for books. */
export function isAllowedBookMime(mime: string, fileName: string): boolean {
  if (mime === "application/pdf") return true;
  // Some browsers/OS send a generic stream type — trust the extension as fallback.
  return mime === "application/octet-stream" && fileName.toLowerCase().endsWith(".pdf");
}

export function isAllowedImageMime(mime: string): boolean {
  return ["image/jpeg", "image/png", "image/webp", "image/gif", "image/svg+xml", "image/avif"].includes(mime);
}
