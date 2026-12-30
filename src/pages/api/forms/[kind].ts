import type { APIRoute } from 'astro';
import { db } from '../../../lib/supabase';
import { fail, isEmail, json, limited, notifyTo, readJson, sendEmail, str } from '../../../lib/server';

export const prerender = false;

type Built = { table: string; row: Record<string, unknown>; subject: string; replyTo?: string };

function build(kind: string, b: Record<string, unknown>): Built | string {
  const email = str(b.email, 200);
  if (!isEmail(email)) return 'Enter a valid email address.';
  switch (kind) {
    case 'newsletter':
      return { table: 'newsletter_subscribers', row: { email: email.toLowerCase() }, subject: 'New newsletter subscriber' };
    case 'volunteer': {
      const name = str(b.name, 160);
      if (!name) return 'Enter your name.';
      const interests = (Array.isArray(b.interests) ? b.interests : []).map((x) => str(x, 60)).filter(Boolean).slice(0, 12);
      return { table: 'volunteers', replyTo: email, subject: `New volunteer: ${name}`, row: { name, email, phone: str(b.phone, 40) || null, location: str(b.location, 160) || null, interests, availability: str(b.availability, 120) || null, message: str(b.message, 4000) || null } };
    }
    case 'partner': {
      const organization = str(b.organization, 200), contact_name = str(b.contact_name, 160), message = str(b.message, 4000);
      if (!organization) return 'Enter your organisation.';
      if (!contact_name) return 'Enter your name.';
      if (!message) return 'Tell us what you’d like to do together.';
      return { table: 'partnerships', replyTo: email, subject: `New partnership enquiry: ${organization}`, row: { organization, contact_name, email, phone: str(b.phone, 40) || null, partnership_type: str(b.partnership_type, 120) || null, message } };
    }
    case 'contact': {
      const name = str(b.name, 160), message = str(b.message, 5000);
      if (!name) return 'Enter your name.';
      if (!message) return 'Write a message.';
      return { table: 'contact_messages', replyTo: email, subject: `New message from ${name}`, row: { name, email, subject: str(b.subject, 200) || null, message } };
    }
    default:
      return 'Unknown form.';
  }
}

export const POST: APIRoute = async ({ params, request }) => {
  const kind = params.kind ?? '';
  const body = await readJson(request);
  if (!body) return fail('Send the form as JSON.');
  if (str(body.website, 200)) return json({ ok: true }); // honeypot: pretend success
  if (limited(request, kind)) return fail('Too many submissions. Please wait a few minutes and try again.', 429);

  const built = build(kind, body);
  if (typeof built === 'string') return fail(built, kind === 'newsletter' || ['volunteer', 'partner', 'contact'].includes(kind) ? 400 : 404);

  const client = db();
  if (!client) return fail('The website isn’t connected to its database yet. Please email us instead.', 503);

  const { error } = await client.from(built.table).insert(built.row);
  if (error) {
    if (error.code === '23505' && kind === 'newsletter') return json({ ok: true }); // already subscribed
    console.error(`[forms:${kind}]`, error);
    return fail('We couldn’t save that just now. Please try again in a moment.', 500);
  }
  await sendEmail(notifyTo(), built.subject, built.row, 'A new submission arrived on the website. You can also find it in the admin dashboard.', built.replyTo);
  return json({ ok: true });
};
