import type { APIRoute } from 'astro';
import { announcePaid, paystackSignatureOk, recordPayment, type PaystackTxn } from '../../../lib/payments';
import { db } from '../../../lib/supabase';

export const prerender = false;

// Paystack → Settings → API Keys & Webhooks → Webhook URL: https://<site>/api/paystack/webhook
export const POST: APIRoute = async ({ request }) => {
  const raw = await request.text();
  if (!paystackSignatureOk(raw, request.headers.get('x-paystack-signature'))) return new Response('invalid signature', { status: 401 });
  let event: { event?: string; data?: PaystackTxn };
  try { event = JSON.parse(raw); } catch { return new Response('bad json', { status: 400 }); }
  if (event.event !== 'charge.success' || !event.data) return new Response('ok');

  const t = event.data, amount = t.amount / 100;
  let updated = await recordPayment(t.reference, { status: 'paid', amount, providerRef: t.reference });
  if (!updated) {
    // A charge we have no row for yet, e.g. a monthly renewal: record it, then confirm.
    const client = db();
    const name = [t.customer?.first_name, t.customer?.last_name].filter(Boolean).join(' ') || String(t.metadata?.name ?? 'Monthly donor');
    const { error } = client
      ? await client.from('donations').insert({
          reference: t.reference, name: name.slice(0, 160), email: t.customer?.email ?? 'unknown@paystack.local', amount,
          currency: 'GHS', frequency: 'monthly', method: 'card', provider: 'paystack', designation: String(t.metadata?.designation ?? '') || null,
        })
      : { error: { code: 'no-db' } };
    if (!error || error.code === '23505') updated = await recordPayment(t.reference, { status: 'paid', amount, providerRef: t.reference });
  }
  if (updated) await announcePaid(t.reference, amount, 'Paystack', t.customer?.email);
  return new Response('ok');
};
