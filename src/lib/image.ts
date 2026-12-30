// Responsive images through Vercel's image optimizer (AVIF/WebP, resized).
// Falls back to the original file in local development.
const SIZES = [480, 768, 1080, 1600];
const optimize = import.meta.env.PROD;

export function src(url: string | null | undefined, width = 1080, quality = 72): string {
  if (!url) return '';
  if (!optimize || url.endsWith('.svg') || url.endsWith('.gif')) return url;
  const w = SIZES.find((s) => s >= width) ?? SIZES[SIZES.length - 1];
  return `/_vercel/image?url=${encodeURIComponent(url)}&w=${w}&q=${quality}`;
}

export function srcset(url: string | null | undefined, max = 1600, quality = 72): string | undefined {
  if (!url || !optimize) return undefined;
  return SIZES.filter((s) => s <= max).map((s) => `${src(url, s, quality)} ${s}w`).join(', ');
}
