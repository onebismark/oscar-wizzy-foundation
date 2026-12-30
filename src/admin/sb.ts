import { createClient } from '@supabase/supabase-js';

export const configured = Boolean(import.meta.env.PUBLIC_SUPABASE_URL && import.meta.env.PUBLIC_SUPABASE_PUBLISHABLE_KEY);

// Placeholder values keep the dashboard from crashing before Supabase is configured;
// App shows a setup message instead of making any calls.
export const sb = createClient(
  (import.meta.env.PUBLIC_SUPABASE_URL as string) || 'https://not-configured.supabase.co',
  (import.meta.env.PUBLIC_SUPABASE_PUBLISHABLE_KEY as string) || 'not-configured',
  { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'pkce', storageKey: 'owf-admin-auth' } },
);

/** Shrinks big photos in the browser before upload (WebP, max 2000px). */
async function shrink(file: File): Promise<Blob> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size < 400_000) return file;
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 2000 / Math.max(bmp.width, bmp.height));
  const canvas = new OffscreenCanvas(Math.round(bmp.width * scale), Math.round(bmp.height * scale));
  canvas.getContext('2d')!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  const out = await canvas.convertToBlob({ type: 'image/webp', quality: 0.84 });
  return out.size < file.size ? out : file;
}

export async function upload(file: File, folder: string): Promise<string> {
  const blob = await shrink(file);
  const ext = blob.type === 'image/webp' ? 'webp' : (file.name.split('.').pop() || 'bin').toLowerCase();
  const base = file.name.replace(/\.[^.]+$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'file';
  const path = `${folder}/${Date.now().toString(36)}-${base}.${ext}`;
  const { error } = await sb.storage.from('media').upload(path, blob, { cacheControl: '31536000', upsert: false, contentType: blob.type || file.type });
  if (error) throw error;
  return sb.storage.from('media').getPublicUrl(path).data.publicUrl;
}
