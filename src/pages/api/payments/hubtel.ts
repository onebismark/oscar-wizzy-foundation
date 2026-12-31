import type { APIRoute } from 'astro';
import { timingSafeEqual } from 'node:crypto';
import { announcePaid, hubtelCallbackToken, recordPayment } from '../../../lib/payments';
import { env } from '../../../lib/server';

export const prerender = false;

// Hubtel calls this URL (set automatically for each checkout) when a payment finishes.
// The URL carries a secret token, and the amount must match the donation before it's marked paid.
export const POST: APIRoute = async ({ request, url }) => {
  const got = Buffer.from(url.searchParams.get('t') ?? ''), expected = Buffer.from(hubtelCallbackToken());
  if (!env('DONATION_WEBHOOK_TOKEN') || got.length !== expected.length || !timingSafeEqual(got, expected)) return new Response('forbidden', { status: 403 });
  const body = (await request.json().catch(() => null)) as { ResponseCode?: string; Data?: { ClientReference?: string; Status?: string; Amount?: number; SalesInvoiceId?: string; CustomerEmail?: string } } | null;
  const d = body?.Data;
  if (!d?.ClientReference) return new Response('ok');
  const paid = body?.ResponseCode === '0000' && String(d.Status).toLowerCase() === 'success';
  const outcome = { status: paid ? ('paid' as const) : ('failed' as const), amount: Number(d.Amount ?? 0), providerRef: d.SalesInvoiceId || d.ClientReference };
  if ((await recordPayment(d.ClientReference, outcome)) && paid) await announcePaid(d.ClientReference, outcome.amount, 'Hubtel', d.CustomerEmail);
  return new Response('ok');
};
