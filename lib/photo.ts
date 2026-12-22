// Psychologists' profile photos: what we accept and where they are served from.
export const MAX_PHOTO_BYTES = 400_000; // the browser resizes to 480 x 480 first, so real uploads are ~30-60 KB
export type PhotoType = "image/jpeg" | "image/png" | "image/webp";

/** The image type from the file's first bytes, ignoring what the upload claims. Null for anything else. */
export function sniffImage(b: Uint8Array): PhotoType | null {
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.length >= 8 && [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((v, i) => b[i] === v)) return "image/png";
  const ascii = (from: number, to: number) => String.fromCharCode(...b.slice(from, to));
  if (b.length >= 12 && ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "image/webp";
  return null;
}

/** The photo's URL, versioned by its last change so browsers can cache it for good. */
export function photoUrl(userId: string, updatedAt: Date | null | undefined): string | null {
  return updatedAt ? `/api/photos/${encodeURIComponent(userId)}?v=${updatedAt.getTime()}` : null;
}
