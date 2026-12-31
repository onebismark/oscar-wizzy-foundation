import type { APIRoute } from 'astro';
import { timingSafeEqual } from 'node:crypto';
import { announcePaid, PROVIDERS, recordPayment } from '../../../lib/payments';
import { env } from '../../../lib/server';

export const prerender = false;

// Flutterwave → Settings → Webhooks: URL https://<site>/api/payments/flutterwave,
// and set the same "Secret hash" as FLUTTERWAVE_WEBHOOK_HASH in Vercel.
export const POST: APIRoute = async ({ request }) => {
  const expected = env('FLUTTERWAVE_WEBHOOK_HASH'), got = request.headers.get('verif-hash') ?? '';
  const a = Buffer.from(expected), b = Buffer.from(got);
  if (!expected || a.length !== b.length || !timingSafeEqual(a, b)) return new Response('invalid hash', { status: 401 });
  const body = (await request.json().catch(() => null)) as { data?: { tx_ref?: string; customer?: { email?: string } } } | null;
  const reference = body?.data?.tx_ref;
  if (!reference) return new Response('ok');
  // Never trust the webhook body for the result: ask Flutterwave directly.
  const outcome = await PROVIDERS.flutterwave.check!(reference, new URLSearchParams()).catch(() => null);
  if (outcome && (await recordPayment(reference, outcome)) && outcome.status === 'paid') {
    await announcePaid(reference, outcome.amount, 'Flutterwave', body?.data?.customer?.email);
  }
  return new Response('ok');
};
