# Oscar Wizzy Foundation — website

**Empowering Youth, Building Communities.** This is the website and admin dashboard for the Oscar Wizzy Foundation, a charity NGO working on youth empowerment, education and community development in Ghana and the diaspora.

Built with [Astro](https://astro.build) for speed. Every public page is static HTML with almost no JavaScript, and only the forms and the admin login run on the server. It's hosted on Vercel.

## Pages

| Page | Path |
| --- | --- |
| Home | `/` |
| About (story, mission, vision, values, team) | `/about` |
| Programmes + one page per programme | `/programs`, `/programs/<name>` |
| Events (upcoming and past) | `/events` |
| News & stories | `/news`, `/news/<name>` |
| Gallery (with a photo viewer) | `/gallery` |
| Get involved (volunteer and partner forms) | `/get-involved` |
| Donate (online link, Mobile Money, bank) | `/donate` |
| Contact | `/contact` |
| **Admin dashboard** | `/admin` |

## Admin dashboard (`/admin`)

The dashboard runs on [Decap CMS](https://decapcms.org). People you allow can log in with GitHub and edit:

- News & stories, Events, Programmes, Team
- Gallery photos and Partner logos
- All page text (home hero, mission, about, get involved, contact)
- Site settings: logo, contact details, WhatsApp, social links, donation details (online link, MoMo, bank) and the home-page impact numbers

Each save becomes a commit to this repo, and Vercel republishes the site in about a minute. Uploaded images go to `public/images/uploads/`.

### One-time setup (about 5 minutes)

1. On GitHub, go to **Settings → Developer settings → OAuth Apps → New OAuth App**.
   - Homepage URL: `https://YOUR-SITE.vercel.app`
   - Authorization callback URL: `https://YOUR-SITE.vercel.app/api/callback`
2. Copy the **Client ID**, then generate a **Client secret** and copy that too.
3. In Vercel, open **Project → Settings → Environment Variables** and add:
   - `OAUTH_GITHUB_CLIENT_ID`
   - `OAUTH_GITHUB_CLIENT_SECRET`
4. Redeploy, open `/admin` and log in with GitHub.

Anyone with write access to this GitHub repo can use the dashboard, and nobody else can. To add editors, add them as collaborators on the repo.

## Forms (contact, volunteer, partner)

Submissions are emailed to you through [Resend](https://resend.com), which has a free tier. Add these in Vercel:

- `RESEND_API_KEY`
- `CONTACT_TO_EMAIL`: where messages should go (separate several addresses with commas)
- `CONTACT_FROM_EMAIL` (optional): a sender on a domain you've verified in Resend

If these aren't set yet, the forms open the visitor's email app addressed to the email in Site settings.

## Run it locally

```bash
npm install
npm run dev          # http://localhost:4321
npm run cms          # in a second terminal: lets /admin edit your local files without logging in
npm run build
```

## Brand

| Token | Colour | Use |
| --- | --- | --- |
| Navy | `#021d32` | Primary brand colour, headers, footer |
| Blue | `#0d5ea8` / `#1877d2` | Links and accents |
| Gold | `#f2b705` | Buttons, highlights, star mark |
| Green | `#0e7a4b` | Ghana accent |
| Cream | `#fbf8f1` | Page background |

Fonts are Fraunces (headings) and Plus Jakarta Sans (body), both self-hosted. The star logo is a placeholder. Upload the real logo in **Admin → Site settings → Logo**, and replace `public/favicon.svg`, `public/og-image.png` and the `icon-*.png` files.

## Still to add

- Real photos: hero, about, programmes, team and gallery
- Contact email, phone, WhatsApp and the other social links
- Donation details (online giving link, MoMo, bank)
- Impact numbers, which you can switch on in Site settings once you have real figures
- A custom domain: set `SITE_URL` in Vercel and update `public/robots.txt`
