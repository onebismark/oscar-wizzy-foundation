import type { APIRoute } from 'astro';
import { db } from '../../lib/supabase';
import { getSettings } from '../../lib/data';
import { canCharge, provider } from '../../lib/payments';
import { fail, isEmail, json, limited, notifyTo, readJson, sendEmail, str } from '../../lib/server';

export const prerender = false;

const ref = () => 'OWF-' + crypto.randomUUID().replace(/-/g, '').slice(0, 14).toUpperCase();

export const POST: APIRoute = async ({ request, url }) => {
  const b = await readJson(request);
  if (!b) return fail('Send the donation as JSON.');
  if (str(b.website, 200)) return json({ ok: true, redirect: '/donate/thanks' });
  if (limited(request, 'donate', 12)) return fail('Too many attempts. Please wait a few minutes.', 429);

  const amount = Math.floor(Number(b.amount));
  const name = str(b.name, 160), email = str(b.email, 200).toLowerCase();
  let frequency: 'one-time' | 'monthly' = b.frequency === 'monthly' ? 'monthly' : 'one-time';
  const method = ['momo', 'card', 'paypal', 'bank'].includes(String(b.method)) ? String(b.method) : 'momo';
  if (!Number.isFinite(amount) || amount < 1 || amount > 10_000_000) return fail('Enter an amount between ₵1 and ₵10,000,000.');
  if (!name) return fail('Enter your name for the receipt.');
  if (!isEmail(email)) return fail('Enter a valid email for your receipt.');

  const client = db();
  if (!client) return fail('Donations aren’t connected yet. Please contact us to give.', 503);

  const s = await getSettings();
  const service = provider(s.donate.provider);
  const wantsOnline = method === 'momo' || method === 'card';
  const link = service.id === 'link' && s.donate.paymentLink ? s.donate.paymentLink : '';
  const online = wantsOnline && !link && canCharge(service);
  if (online && frequency === 'monthly' && !service.monthly) frequency = 'one-time';

  const reference = ref();
  const row = {
    reference, name, email, phone: str(b.phone, 40) || null, amount, currency: 'GHS', frequency, method,
    designation: str(b.designation, 200) || null, anonymous: Boolean(b.anonymous), status: online ? 'pending' : 'pledged',
    provider: online ? service.id : link ? 'link' : null,
  };
  const { error } = await client.from('donations').insert(row);
  if (error) { console.error('[donate] insert', error); return fail('We couldn’t start your donation. Please try again.', 500); }

  const thanks = new URL('/donate/thanks', url.origin);
  thanks.searchParams.set('reference', reference);

  if (online) {
    thanks.searchParams.set('p', service.id);
    try {
      const redirect = await service.start!({
        reference, amount, email, name, phone: row.phone ?? undefined, method: method as 'momo' | 'card',
        frequency, returnUrl: thanks.href, designation: row.designation,
      });
      return json({ ok: true, redirect });
    } catch (e) {
      console.error(`[donate] ${service.id}`, e);
      return fail('Checkout is unavailable right now. Please try again shortly or choose another way to give.', 502);
    }
  }

  if (link) {
    // A payment link (e.g. a Paystack, Hubtel or Flutterwave payment page) set in the admin.
    await sendEmail(notifyTo(), `New donation started: ₵${amount} from ${name}`, row, 'A donor was sent to the payment link. Check the payment service to confirm it arrived.', email);
    return json({ ok: true, redirect: link });
  }

  // Pledges: PayPal, bank/MoMo transfer, or online checkout not configured yet
  thanks.searchParams.set('m', method);
  thanks.searchParams.set('a', String(amount));
  await Promise.all([
    sendEmail(notifyTo(), `New pledge: ₵${amount} from ${name}`, row, 'A donor pledged a gift. Follow up to complete it.', email),
    sendEmail(email, 'Thank you for your pledge', {
      Reference: reference, Amount: `₵${amount}${frequency === 'monthly' ? ' a month' : ''}`,
      ...(method === 'paypal' && s.donate.paypalLink ? { 'Complete on PayPal': s.donate.paypalLink } : {}),
      ...(method === 'bank' && s.donate.bank.account ? { Bank: s.donate.bank.name, 'Account name': s.donate.bank.accountName, 'Account number': s.donate.bank.account } : {}),
      ...(method === 'bank' && s.donate.momo.number ? { 'MoMo number': s.donate.momo.number, 'MoMo name': s.donate.momo.name, Network: s.donate.momo.network } : {}),
    }, 'Thank you for choosing to support the Oscar Wizzy Foundation. Here are the details to complete your gift. Please use your reference so we can match it.'),
  ]);
  return json({ ok: true, redirect: thanks.pathname + thanks.search });
};
