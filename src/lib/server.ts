// Server-only helpers for API routes. Secrets come from process.env at runtime.
export const env = (k: string) => (process.env[k] ?? '').trim();

export const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

export const fail = (error: string, status = 400) => json({ ok: false, error }, status);

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
export const isEmail = (v: unknown): v is string => typeof v === 'string' && v.length <= 200 && EMAIL.test(v.trim());

export function str(v: unknown, max: number): string {
  return typeof v === 'string' ? v.trim().slice(0, max) : '';
}

export async function readJson(request: Request): Promise<Record<string, unknown> | null> {
  if (!(request.headers.get('content-type') ?? '').includes('application/json')) return null;
  const len = Number(request.headers.get('content-length') ?? 0);
  if (len > 32_000) return null;
  try { const b = await request.json(); return b && typeof b === 'object' ? b : null; } catch { return null; }
}

/** Very small per-instance rate limit to slow down form spam. */
const hits = new Map<string, number[]>();
export function limited(request: Request, key: string, max = 8, windowMs = 10 * 60_000): boolean {
  const ip = request.headers.get('x-real-ip') ?? request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'local';
  const id = `${key}:${ip}`, now = Date.now();
  const list = (hits.get(id) ?? []).filter((t) => now - t < windowMs);
  list.push(now); hits.set(id, list);
  if (hits.size > 5000) hits.clear();
  return list.length > max;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Sends an email through Resend if it is configured; never throws. */
export async function sendEmail(to: string | string[], subject: string, rows: Record<string, unknown>, intro = '', replyTo?: string) {
  const key = env('RESEND_API_KEY');
  if (!key || !to || (Array.isArray(to) && !to.length)) return false;
  const table = Object.entries(rows)
    .filter(([, v]) => v !== '' && v != null && !(Array.isArray(v) && !v.length))
    .map(([k, v]) => `<tr><td style="padding:6px 16px 6px 0;color:#48606f;vertical-align:top;white-space:nowrap">${esc(k)}</td><td style="padding:6px 0;color:#142735">${esc(Array.isArray(v) ? v.join(', ') : String(v)).replace(/\n/g, '<br>')}</td></tr>`)
    .join('');
  const html = `<div style="font-family:system-ui,-apple-system,Segoe UI,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#142735">
    <p style="font-weight:700;font-size:18px;color:#0b2a3c;margin:0 0 4px">Oscar Wizzy Foundation</p>
    ${intro ? `<p style="font-size:15px;line-height:1.6">${esc(intro)}</p>` : ''}
    <table style="border-collapse:collapse;font-size:14px;margin-top:12px">${table}</table></div>`;
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: env('EMAIL_FROM') || 'Oscar Wizzy Foundation <onboarding@resend.dev>', to, subject, html, ...(replyTo ? { reply_to: replyTo } : {}) }),
    });
    if (!res.ok) console.error('[email] Resend error', res.status, await res.text());
    return res.ok;
  } catch (e) { console.error('[email] failed', e); return false; }
}

export const notifyTo = () => env('NOTIFY_EMAIL').split(',').map((s) => s.trim()).filter(Boolean);
