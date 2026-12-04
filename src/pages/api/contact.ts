import type { APIRoute } from 'astro';

export const prerender = false;

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export const POST: APIRoute = async ({ request }) => {
  const form = await request.formData();
  // Spam trap: real people never fill the hidden field.
  if (form.get('company_website')) return Response.json({ ok: true });

  const pick = (...keys: string[]) => keys.map((k) => String(form.get(k) ?? '').trim()).find(Boolean) ?? '';
  const name = pick('name', 'contact_person', 'contactName', 'organization').slice(0, 200) || 'Website visitor';
  const email = pick('email').slice(0, 200);
  const type = String(form.get('type') ?? 'contact').slice(0, 20);
  if (!/^\S+@\S+\.\S+$/.test(email)) {
    return Response.json({ ok: false, error: 'Please enter a valid email address.' }, { status: 400 });
  }

  const key = process.env.RESEND_API_KEY;
  const to = process.env.CONTACT_TO_EMAIL;
  if (!key || !to) return Response.json({ ok: false, error: 'Online forms are not connected yet. Please email us directly for now.' }, { status: 503 });

  const rows = [...form.entries()]
    .filter(([k]) => !['company_website', 'type'].includes(k))
    .map(([k, v]) => `<tr><td style="padding:4px 12px 4px 0;font-weight:600">${esc(k)}</td><td>${esc(String(v)).replace(/\n/g, '<br>')}</td></tr>`)
    .join('');

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: process.env.CONTACT_FROM_EMAIL || 'Oscar Wizzy Foundation <onboarding@resend.dev>',
      to: to.split(',').map((s) => s.trim()),
      reply_to: email,
      subject: `New ${type} submission from ${name}`,
      html: `<h2>New ${esc(type)} submission</h2><table>${rows}</table>`,
    }),
  });

  if (!res.ok) return Response.json({ ok: false, error: 'Could not send right now.' }, { status: 502 });
  return Response.json({ ok: true });
};
