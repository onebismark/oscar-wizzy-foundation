// Payment services the foundation can switch between in the admin (Site settings → Donations).
// Secret keys never live in the database: each service reads its own keys from the
// Vercel environment, so switching service in the admin is safe and instant.
import { createHmac, timingSafeEqual } from 'node:crypto';
import { env } from './server';
import { db } from './supabase';

export type ProviderId = 'paystack' | 'flutterwave' | 'hubtel' | 'link' | 'manual';
export type Outcome = { status: 'paid' | 'failed' | 'pending'; amount: number; providerRef?: string };

export interface StartOpts {
  reference: string; amount: number; email: string; name: string; phone?: string;
  method: 'momo' | 'card'; frequency: 'one-time' | 'monthly'; returnUrl: string; designation?: string | null;
}

export interface Provider {
  id: ProviderId;
  label: string;
  /** Environment variables this service needs. */
  keys: string[];
  /** Whether this service can charge monthly gifts automatically. */
  monthly: boolean;
  start?: (o: StartOpts) => Promise<string>;
  check?: (reference: string, query: URLSearchParams) => Promise<Outcome>;
}

export const PROVIDER_IDS: ProviderId[] = ['paystack', 'flutterwave', 'hubtel', 'link', 'manual'];

const ready = (p: Provider) => p.keys.every((k) => Boolean(env(k)));

async function getJson<T>(res: Response, label: string): Promise<T> {
  const body = (await res.json().catch(() => ({}))) as T & { message?: string };
  if (!res.ok) throw new Error(`${label} ${res.status}: ${body?.message ?? ''}`);
  return body;
}

// ---------- Paystack ----------
async function paystack<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch('https://api.paystack.co' + path, {
    ...init,
    headers: { Authorization: `Bearer ${env('PAYSTACK_SECRET_KEY')}`, 'Content-Type': 'application/json' },
  });
  const body = await getJson<{ status?: boolean; message?: string; data?: T }>(res, 'Paystack');
  if (!body.status) throw new Error(body.message || 'Paystack error');
  return body.data as T;
}

export interface PaystackTxn {
  status: string; reference: string; amount: number; currency: string;
  customer?: { email?: string; first_name?: string; last_name?: string }; metadata?: Record<string, unknown>;
}

export const paystackVerify = (reference: string) => paystack<PaystackTxn>(`/transaction/verify/${encodeURIComponent(reference)}`);

export function paystackSignatureOk(raw: string, signature: string | null): boolean {
  const key = env('PAYSTACK_SECRET_KEY');
  if (!signature || !key) return false;
  const a = Buffer.from(createHmac('sha512', key).update(raw).digest('hex')), b = Buffer.from(signature);
  return a.length === b.length && timingSafeEqual(a, b);
}

const paystackProvider: Provider = {
  id: 'paystack', label: 'Paystack', keys: ['PAYSTACK_SECRET_KEY'], monthly: true,
  async start(o) {
    let plan: string | undefined;
    if (o.frequency === 'monthly') {
      plan = (await paystack<{ plan_code: string }>('/plan', {
        method: 'POST',
        body: JSON.stringify({ name: `Monthly gift ₵${o.amount}`, interval: 'monthly', amount: Math.round(o.amount * 100), currency: 'GHS' }),
      })).plan_code;
    }
    const data = await paystack<{ authorization_url: string }>('/transaction/initialize', {
      method: 'POST',
      body: JSON.stringify({
        email: o.email, amount: Math.round(o.amount * 100), currency: 'GHS', reference: o.reference, callback_url: o.returnUrl,
        channels: o.method === 'momo' ? ['mobile_money'] : ['card'], ...(plan ? { plan } : {}),
        metadata: { name: o.name, designation: o.designation, frequency: o.frequency, custom_fields: [{ display_name: 'Gift to', variable_name: 'designation', value: o.designation || 'Where needed most' }] },
      }),
    });
    return data.authorization_url;
  },
  async check(reference) {
    const t = await paystackVerify(reference);
    const status = t.status === 'success' ? 'paid' : t.status === 'failed' || t.status === 'abandoned' ? 'failed' : 'pending';
    return { status, amount: t.amount / 100, providerRef: t.reference };
  },
};

// ---------- Flutterwave (v3 Standard checkout) ----------
const flutterwaveProvider: Provider = {
  id: 'flutterwave', label: 'Flutterwave', keys: ['FLUTTERWAVE_SECRET_KEY'], monthly: false,
  async start(o) {
    const res = await fetch('https://api.flutterwave.com/v3/payments', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env('FLUTTERWAVE_SECRET_KEY')}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tx_ref: o.reference, amount: o.amount, currency: 'GHS', redirect_url: o.returnUrl,
        payment_options: o.method === 'momo' ? 'mobilemoneyghana' : 'card',
        customer: { email: o.email, name: o.name, ...(o.phone ? { phonenumber: o.phone } : {}) },
        customizations: { title: 'Oscar Wizzy Foundation', description: o.designation || 'Donation' },
        meta: { designation: o.designation ?? '' },
      }),
    });
    const body = await getJson<{ status?: string; data?: { link?: string } }>(res, 'Flutterwave');
    if (body.status !== 'success' || !body.data?.link) throw new Error('Flutterwave did not return a checkout link');
    return body.data.link;
  },
  async check(reference) {
    const res = await fetch(`https://api.flutterwave.com/v3/transactions/verify_by_reference?tx_ref=${encodeURIComponent(reference)}`, {
      headers: { Authorization: `Bearer ${env('FLUTTERWAVE_SECRET_KEY')}` },
    });
    const body = await getJson<{ data?: { status?: string; amount?: number; currency?: string; id?: number } }>(res, 'Flutterwave');
    const d = body.data ?? {};
    const status = d.status === 'successful' && d.currency === 'GHS' ? 'paid' : d.status === 'failed' || d.status === 'cancelled' ? 'failed' : 'pending';
    return { status, amount: Number(d.amount ?? 0), providerRef: d.id ? String(d.id) : reference };
  },
};

// ---------- Hubtel (Online Checkout) ----------
/** A secret for Hubtel's callback URL, derived from the webhook token so nothing extra needs setting. */
export const hubtelCallbackToken = () => createHmac('sha256', env('DONATION_WEBHOOK_TOKEN') || 'unset').update('hubtel-callback').digest('hex').slice(0, 40);

const hubtelAuth = () => 'Basic ' + Buffer.from(`${env('HUBTEL_CLIENT_ID')}:${env('HUBTEL_CLIENT_SECRET')}`).toString('base64');

const hubtelProvider: Provider = {
  id: 'hubtel', label: 'Hubtel', keys: ['HUBTEL_CLIENT_ID', 'HUBTEL_CLIENT_SECRET', 'HUBTEL_MERCHANT_ACCOUNT'], monthly: false,
  async start(o) {
    const origin = new URL(o.returnUrl).origin;
    const callback = new URL('/api/payments/hubtel', origin);
    callback.searchParams.set('t', hubtelCallbackToken());
    const cancel = new URL('/donate', origin);
    const res = await fetch('https://payproxyapi.hubtel.com/items/initiate', {
      method: 'POST',
      headers: { Authorization: hubtelAuth(), 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        totalAmount: o.amount, description: `Donation to Oscar Wizzy Foundation${o.designation ? ` (${o.designation})` : ''}`,
        callbackUrl: callback.href, returnUrl: o.returnUrl, cancellationUrl: cancel.href,
        merchantAccountNumber: env('HUBTEL_MERCHANT_ACCOUNT'), clientReference: o.reference,
      }),
    });
    const body = await getJson<{ responseCode?: string; data?: { checkoutUrl?: string } }>(res, 'Hubtel');
    if (!body.data?.checkoutUrl) throw new Error('Hubtel did not return a checkout link');
    return body.data.checkoutUrl;
  },
  // Hubtel's status API only answers from whitelisted servers, so the thanks page relies on
  // the callback having recorded the result (see donationState below).
};

const linkProvider: Provider = { id: 'link', label: 'Payment link', keys: [], monthly: false };
const manualProvider: Provider = { id: 'manual', label: 'Transfers only', keys: [], monthly: false };

export const PROVIDERS: Record<ProviderId, Provider> = {
  paystack: paystackProvider, flutterwave: flutterwaveProvider, hubtel: hubtelProvider, link: linkProvider, manual: manualProvider,
};

export const provider = (id: unknown): Provider => PROVIDERS[(PROVIDER_IDS as string[]).includes(String(id)) ? (id as ProviderId) : 'paystack'];

/** True when this service can take money online right now. */
export const canCharge = (p: Provider) => Boolean(p.start) && ready(p);

/** Which services have their keys set in Vercel (no secrets are revealed). */
export const readiness = () => Object.fromEntries(PROVIDER_IDS.map((id) => [id, ready(PROVIDERS[id])])) as Record<ProviderId, boolean>;

/** Marks a donation paid or failed through the token-guarded database function. */
export async function recordPayment(reference: string, o: Outcome): Promise<boolean> {
  const client = db(), token = env('DONATION_WEBHOOK_TOKEN');
  if (!client || !token) { console.error('[payments] Supabase or DONATION_WEBHOOK_TOKEN missing'); return false; }
  if (o.status === 'pending') return false;
  const { data, error } = await client.rpc('confirm_donation', {
    p_reference: reference, p_amount: o.amount, p_provider_ref: o.providerRef ?? reference, p_status: o.status, p_token: token,
  });
  if (error) { console.error('[payments] confirm failed', error); return false; }
  return Boolean(data);
}

/** The recorded status of a donation, readable only by its (unguessable) reference. */
export async function donationState(reference: string): Promise<{ status: string; amount: number } | null> {
  const client = db();
  if (!client) return null;
  const { data, error } = await client.rpc('donation_state', { p_reference: reference });
  if (error || !data || !(data as unknown[]).length) return null;
  const row = (data as { status: string; amount: number }[])[0];
  return { status: row.status, amount: Number(row.amount) };
}

/** Emails the team (and the donor when we know their address) once a gift is confirmed. */
export async function announcePaid(reference: string, amount: number, via: string, donorEmail?: string) {
  const { notifyTo, sendEmail } = await import('./server');
  const total = `₵${amount.toLocaleString('en-US')}`;
  await Promise.all([
    sendEmail(notifyTo(), `Donation received: ${total}`, { Reference: reference, Amount: total, 'Paid with': via, Email: donorEmail ?? '' }, `A donation was paid through ${via}.`),
    donorEmail ? sendEmail(donorEmail, 'Thank you for your donation', { Reference: reference, Amount: total, Date: new Date().toLocaleDateString('en-GB') }, 'Thank you for giving to the Oscar Wizzy Foundation. This email is your receipt.') : null,
  ]);
}
