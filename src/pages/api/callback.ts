import type { APIRoute } from 'astro';

// Step 2 of the admin login: GitHub sends the editor back here with a code,
// which we swap for a token and hand to the dashboard window.
export const prerender = false;

const page = (status: 'success' | 'error', content: object, origin: string) => `<!doctype html>
<html><body><p>${status === 'success' ? 'Logged in. You can close this window.' : 'Login failed.'}</p>
<script>
(function () {
  var msg = 'authorization:github:${status}:' + ${JSON.stringify(JSON.stringify(content))};
  function receive(e) {
    if (e.origin !== ${JSON.stringify(origin)}) return;
    window.opener.postMessage(msg, e.origin);
    window.removeEventListener('message', receive, false);
  }
  window.addEventListener('message', receive, false);
  if (window.opener) window.opener.postMessage('authorizing:github', ${JSON.stringify(origin)});
})();
</script></body></html>`;

export const GET: APIRoute = async ({ request, cookies }) => {
  const url = new URL(request.url);
  const origin = url.origin;
  const html = (s: 'success' | 'error', c: object) =>
    new Response(page(s, c, origin), { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });

  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const expected = cookies.get('owf_oauth_state')?.value;
  cookies.delete('owf_oauth_state', { path: '/api' });
  if (!code || !state || state !== expected) return html('error', { message: 'Invalid login state. Please try again.' });

  const res = await fetch('https://github.com/login/oauth/access_token', {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({
      client_id: process.env.OAUTH_GITHUB_CLIENT_ID,
      client_secret: process.env.OAUTH_GITHUB_CLIENT_SECRET,
      code,
      redirect_uri: `${origin}/api/callback`,
    }),
  });
  const data = (await res.json().catch(() => ({}))) as { access_token?: string; error_description?: string };
  if (!data.access_token) return html('error', { message: data.error_description || 'GitHub did not return a token.' });
  return html('success', { token: data.access_token, provider: 'github' });
};
