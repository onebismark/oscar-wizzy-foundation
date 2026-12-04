import type { APIRoute } from 'astro';

// Step 1 of the admin login: send the editor to GitHub to approve access.
export const prerender = false;

export const GET: APIRoute = ({ request, cookies, redirect }) => {
  const clientId = process.env.OAUTH_GITHUB_CLIENT_ID;
  if (!clientId) {
    return new Response('Admin login is not set up yet: add OAUTH_GITHUB_CLIENT_ID and OAUTH_GITHUB_CLIENT_SECRET in Vercel (see README).', { status: 500 });
  }
  const state = crypto.randomUUID();
  cookies.set('owf_oauth_state', state, { httpOnly: true, secure: true, sameSite: 'lax', path: '/api', maxAge: 600 });

  const origin = new URL(request.url).origin;
  const url = new URL('https://github.com/login/oauth/authorize');
  url.searchParams.set('client_id', clientId);
  url.searchParams.set('redirect_uri', `${origin}/api/callback`);
  url.searchParams.set('scope', 'repo,user');
  url.searchParams.set('state', state);
  return redirect(url.toString(), 302);
};
