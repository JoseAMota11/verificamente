const PATH = /^\/reels?\/([A-Za-z0-9_-]+)\/?$/;

/**
 * Canonical form of one original Instagram Reel publication, or null.
 * Only the publication ID survives: query, fragment and `/reel/` vs `/reels/` are not identity.
 * The result is the exact form the acquisition tool was validated with.
 */
export function canonicalInstagramReel(value: string): string | null {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || url.username || url.password || url.port
      || (url.hostname !== "www.instagram.com" && url.hostname !== "instagram.com")) return null;
  const match = PATH.exec(url.pathname);
  return match ? `https://www.instagram.com/reels/${match[1]}` : null;
}
