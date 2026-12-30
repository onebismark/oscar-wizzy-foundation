import type { APIRoute } from 'astro';
import { recordResult, validSignature, type Txn } from '../../../lib/paystack';
import { notifyTo, sendEmail } from '../../../lib/server';

export const prerender = false;

// Paystack → Settings → API Keys & Webhooks → Webhook URL: https://<site>/api/paystack/webhook
export const POST: APIRoute = async ({ request }) => {
  const raw = await request.text();
  if (!validSignature(raw, request.headers.get('x-paystack-signature'))) return new Response('invalid signature', { status: 401 });
  let event: { event?: string; data?: Txn };
  try { event = JSON.parse(raw); } catch { return new Response('bad json', { status: 400 }); }
  if (event.event === 'charge.success' && event.data) {
    const t = event.data;
    const updated = await recordResult(t);
    if (updated) {
      const amount = `₵${(t.amount / 100).toLocaleString('en-US')}`;
      await Promise.all([
        sendEmail(notifyTo(), `Donation received: ${amount}`, { Reference: t.reference, Amount: amount, Email: t.customer?.email ?? '' }, 'A donation was paid through Paystack.'),
        t.customer?.email ? sendEmail(t.customer.email, 'Thank you for your donation', { Reference: t.reference, Amount: amount, Date: new Date().toLocaleDateString('en-GB') }, 'Thank you for giving to the Oscar Wizzy Foundation. This email is your receipt.') : null,
      ]);
    }
  }
  return new Response('ok');
};
