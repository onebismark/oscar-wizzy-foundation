# Oscar Wizzy Foundation

Website and admin dashboard for the [Oscar Wizzy Foundation](https://oscar-wizzy-fdn.vercel.app), a charity NGO advancing youth empowerment, education and community development across Ghana and the diaspora.

**Stack:** Astro 7 (server-rendered with edge caching on Vercel) · Supabase (Postgres, Auth, Storage) · Paystack, Flutterwave or Hubtel (Mobile Money and card, switchable in the admin) · Resend (email) · Preact (admin only).

The public site ships almost no JavaScript, serves optimised AVIF/WebP images and caches every page at the edge for 60 seconds, so edits made in the admin go live within a minute with no redeploy.

## Pages

| Path | What it is |
| --- | --- |
| `/` | Home: hero, live fundraising, impact, projects, ways to help, news |
| `/about` | Story, mission, vision, values, impact numbers, team |
| `/projects`, `/projects/<slug>` | Projects with funding progress and a filter |
| `/news`, `/news/<slug>` | Stories from the field |
| `/gallery` | Photos with a full-screen viewer, plus an optional event video |
| `/get-involved` | Volunteer, partner or give |
| `/volunteer`, `/partner`, `/contact` | Forms saved to the database (and emailed to you) |
| `/donate` | One-time or monthly gifts by Mobile Money, card, PayPal or transfer |
| `/donate/thanks` | Payment confirmation and receipt |
| `/privacy` | Privacy notice |
| `/preview/classic`, `/preview/story` | Preview either home page layout (not indexed) |
| `/admin` | Admin dashboard |

## Admin dashboard (`/admin`)

- **Dashboard:** money raised (total and this month), new applications, unread messages, latest donations.
- **Inbox:** donations, volunteers, partnerships, messages and newsletter subscribers. Search, filter by status, open any entry, change its status, reply by email, export to CSV.
- **Website:** add, edit, hide or delete projects, news, gallery photos and team members. Upload photos straight from your phone (they're resized automatically).
- **Site settings:** home page layout (Classic or Story, with previews), how many projects the home page shows, show or hide impact numbers, partner logos, testimonials, hero text and photo, contact details, social links (Facebook, Instagram, TikTok, YouTube, X, LinkedIn, Threads, all shown as icons in the footer), impact numbers, partners, donation amounts, PayPal and transfer details, gallery video.
- **Page text:** every heading, paragraph, button label and page photo on the site, page by page (home, about, projects, news, gallery, get involved, volunteer, partner, contact, donate, footer, privacy). Anything left empty falls back to the original wording, and each page has a **Restore original** button.
- **Team access:** give or remove dashboard access by email.

**Signing in for the first time:** open `/admin`, choose **First time? Create your account**, use an email on the access list, then confirm it from your inbox. Only confirmed emails on the list can see any data. That's enforced by the database (row-level security), not just the page.

## Environment variables (Vercel → Settings → Environment Variables)

| Name | Required | What it's for |
| --- | --- | --- |
| `PUBLIC_SUPABASE_URL` | Yes | Supabase project URL |
| `PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Yes | Supabase publishable key (safe in the browser; RLS protects data) |
| `DONATION_WEBHOOK_TOKEN` | For donations | Lets the server mark donations as paid. Its value is stored in the database (`private.secrets`) |
| `PAYSTACK_SECRET_KEY` | If using Paystack | Paystack secret key |
| `FLUTTERWAVE_SECRET_KEY`, `FLUTTERWAVE_WEBHOOK_HASH` | If using Flutterwave | Secret key, and the webhook secret hash you set in Flutterwave |
| `HUBTEL_CLIENT_ID`, `HUBTEL_CLIENT_SECRET`, `HUBTEL_MERCHANT_ACCOUNT` | If using Hubtel | API ID, API key and merchant account number |
| `RESEND_API_KEY`, `NOTIFY_EMAIL`, `EMAIL_FROM` | Optional | Email alerts for new submissions and donor receipts |
| `SITE_URL` | Optional | Your custom domain, e.g. `https://oscarwizzyfoundation.org` |

The site never shows an empty page: if the database is unreachable or not configured, it falls back to the content bundled in `src/lib/fallback.json`.

## Payments

The admin chooses the payment service: **Site settings → Donations → Payment service**. Switching takes effect on the donate page within a minute, with no redeploy.

| Service | Needs | Monthly giving | Webhook URL |
| --- | --- | --- | --- |
| Paystack | `PAYSTACK_SECRET_KEY` | Yes (subscriptions) | `/api/paystack/webhook` |
| Flutterwave | `FLUTTERWAVE_SECRET_KEY`, `FLUTTERWAVE_WEBHOOK_HASH` | No | `/api/payments/flutterwave` |
| Hubtel | `HUBTEL_CLIENT_ID`, `HUBTEL_CLIENT_SECRET`, `HUBTEL_MERCHANT_ACCOUNT` | No | Set automatically per checkout |
| Payment link | A https link entered in the admin | No | None: confirm payments in the service's own dashboard |
| Transfers only | MoMo, bank or PayPal details in the admin | No | None |

All online services also need `DONATION_WEBHOOK_TOKEN`. Secret keys live only in Vercel, never in the database. If the chosen service's keys are missing, gifts are saved as pledges and donors are emailed how to finish. The admin shows which services have their keys added.

Each payment is double-checked with the service before a donation is marked paid, and the amount must match. Paid donations appear in the admin and donors get an email receipt.

## Database

The schema lives in `supabase/migrations/`: tables for content and submissions, row-level security on every table, a `media` storage bucket, and a token-guarded `confirm_donation()` function for payment webhooks.

## Development

```bash
npm install
cp .env.example .env   # fill in the Supabase values
npm run dev            # http://localhost:4321
npm run check          # type-check
npm run build
```

## Project layout

```
src/
  pages/            public pages, /admin, and API routes (forms, donate, payment webhooks)
  components/       header, footer, cards, images, funding bar
  layouts/Site.astro
  lib/              data access with fallback, payment services, email, formatting, image helpers
  admin/            Preact admin app
  styles/site.css   design system
supabase/migrations/
public/images/      foundation photos
```
