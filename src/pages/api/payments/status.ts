import type { APIRoute } from 'astro';
import { readiness } from '../../../lib/payments';
import { env, json } from '../../../lib/server';

export const prerender = false;

// Tells the admin which payment services have their keys in Vercel. Reveals no secrets.
export const GET: APIRoute = () =>
  json({ ok: true, ready: readiness(), webhookToken: Boolean(env('DONATION_WEBHOOK_TOKEN')), flutterwaveHash: Boolean(env('FLUTTERWAVE_WEBHOOK_HASH')) });
