# Oscar Wizzy Foundation — website

**Empowering Youth, Building Communities.** This is the website and admin dashboard for the Oscar Wizzy Foundation, a charity NGO working on youth empowerment, education and community development in Ghana and the diaspora.

Built with [Astro](https://astro.build) for speed. Every public page is static HTML with almost no JavaScript, and only the forms and the admin login run on the server. It's hosted on Vercel.

## Pages

Rebuilt to match the original site, using its own layout, styles, photos and copy.

| Page | Path |
| --- | --- |
| Home | `/` |
| About | `/about` |
| Projects (filter by active or completed) | `/projects` |
| Gallery (event video and photos) | `/gallery` |
| News | `/news` |
| Get involved | `/get-involved` |
| Volunteer form | `/volunteer` |
| Partnership form | `/partnership` |
| Donate (one-time or monthly, MoMo, card, PayPal) | `/donate` |
| Contact | `/contact` |
| **Admin dashboard** | `/admin` |

Content lives in `src/data/` (`projects.json`, `news.json`, `gallery.json`, `settings.json`), and you can edit all of it from the admin dashboard.

## Admin dashboard (`/admin`)

The dashboard runs on [Decap CMS](https://decapcms.org). People you allow can log in with GitHub and edit:

- Projects, with fundraising progress and whether each shows on the home page
- News & updates
- Gallery photos and the event highlight video
- Site settings: email, location, link hub, social links, impact numbers, partner names and donation links (Paystack and PayPal)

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

Submissions from the volunteer, partnership, contact, newsletter and donation forms are emailed to you through [Resend](https://resend.com), which has a free tier. Add these in Vercel:

- `RESEND_API_KEY`
- `CONTACT_TO_EMAIL`: where messages should go (separate several addresses with commas)
- `CONTACT_FROM_EMAIL` (optional): a sender on a domain you've verified in Resend

Until these are set, visitors see a message asking them to email you directly.

## Run it locally

```bash
npm install
npm run dev          # http://localhost:4321
npm run cms          # in a second terminal: lets /admin edit your local files without logging in
npm run build
```

## Donations

Add your Paystack payment page link (for Mobile Money and card) and your PayPal link in **Admin → Site settings → Donations**. The donate button sends the donor to the right checkout, and the donation details are emailed to you.

## Event video

The event highlight video (`public/videos/event-highlight.mp4`) wasn't part of the uploaded files. Upload it from **Admin → Website content → Gallery**, or add the file to `public/videos/`. Until then the gallery shows the video's poster image.
