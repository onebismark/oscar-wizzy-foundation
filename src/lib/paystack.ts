import { createHmac, timingSafeEqual } from 'node:crypto';
import { env } from './server';
import { db } from './supabase';

const API = 'https://api.paystack.co';

async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(API + path, {
    ...init,
    headers: { Authorization: `Bearer ${env('PAYSTACK_SECRET_KEY')}`, 'Content-Type': 'application/json', ...(init.headers ?? {}) },
  });
  const body = (await res.json().catch(() => ({}))) as { status?: boolean; message?: string; data?: T };
  if (!res.ok || !body.status) throw new Error(body.message || `Paystack ${res.status}`);
  return body.data as T;
}

export const paystackReady = () => Boolean(env('PAYSTACK_SECRET_KEY'));

export async function createMonthlyPlan(amountGhs: number): Promise<string> {
  const plan = await call<{ plan_code: string }>('/plan', {
    method: 'POST',
    body: JSON.stringify({ name: `Monthly gift ₵${amountGhs}`, interval: 'monthly', amount: Math.round(amountGhs * 100), currency: 'GHS' }),
  });
  return plan.plan_code;
}

export async function initialize(opts: {
  email: string; amountGhs: number; reference: string; callbackUrl: string; channels: string[];
  plan?: string; metadata: Record<string, unknown>;
}): Promise<string> {
  const data = await call<{ authorization_url: string }>('/transaction/initialize', {
    method: 'POST',
    body: JSON.stringify({
      email: opts.email, amount: Math.round(opts.amountGhs * 100), currency: 'GHS', reference: opts.reference,
      callback_url: opts.callbackUrl, channels: opts.channels, metadata: opts.metadata, ...(opts.plan ? { plan: opts.plan } : {}),
    }),
  });
  return data.authorization_url;
}

export interface Txn { status: string; reference: string; amount: number; currency: string; customer?: { email?: string; first_name?: string; last_name?: string }; metadata?: Record<string, unknown> }

export const verify = (reference: string) => call<Txn>(`/transaction/verify/${encodeURIComponent(reference)}`);

export function validSignature(raw: string, signature: string | null): boolean {
  if (!signature || !paystackReady()) return false;
  const expected = createHmac('sha512', env('PAYSTACK_SECRET_KEY')).update(raw).digest('hex');
  const a = Buffer.from(expected), b = Buffer.from(signature);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Marks a donation paid or failed in Supabase through the token-guarded function. */
export async function recordResult(t: Txn): Promise<boolean> {
  const client = db();
  const token = env('DONATION_WEBHOOK_TOKEN');
  if (!client || !token) { console.error('[paystack] Supabase or DONATION_WEBHOOK_TOKEN missing'); return false; }
  const status = t.status === 'success' ? 'paid' : 'failed';
  const amount = t.amount / 100;
  const run = () => client.rpc('confirm_donation', { p_reference: t.reference, p_amount: amount, p_provider_ref: t.reference, p_status: status, p_token: token });
  let { data, error } = await run();
  if (error) { console.error('[paystack] confirm failed', error); return false; }
  if (!data && status === 'paid') {
    // A charge we have no row for yet, e.g. a monthly renewal: record it, then confirm.
    const name = [t.customer?.first_name, t.customer?.last_name].filter(Boolean).join(' ') || String(t.metadata?.name ?? 'Monthly donor');
    const { error: insErr } = await client.from('donations').insert({
      reference: t.reference, name: name.slice(0, 160), email: t.customer?.email ?? 'unknown@paystack.local', amount,
      currency: 'GHS', frequency: 'monthly', method: 'card', designation: String(t.metadata?.designation ?? '') || null,
    });
    if (insErr && insErr.code !== '23505') { console.error('[paystack] insert renewal failed', insErr); return false; }
    ({ data, error } = await run());
  }
  return Boolean(data);
}
