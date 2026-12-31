import { useEffect, useState } from 'preact/hooks';
import { ImageField } from './Content';
import { sb } from './sb';
import { Icon, Spinner, errText, toast, when } from './ui';

type S = Record<string, any>;
const get = (o: S, path: string) => path.split('.').reduce((a, k) => (a == null ? a : a[k]), o);
const setIn = (o: S, path: string, v: unknown): S => {
  const [k, ...rest] = path.split('.');
  return { ...o, [k]: rest.length ? setIn(o[k] ?? {}, rest.join('.'), v) : v };
};

function Text({ s, path, label, set, hint, area }: { s: S; path: string; label: string; set: (p: string, v: unknown) => void; hint?: string; area?: boolean }) {
  return (
    <label class={`fld ${area ? 'wide' : ''}`}>
      <span>{label}</span>
      {area ? <textarea rows={3} value={String(get(s, path) ?? '')} onInput={(e) => set(path, e.currentTarget.value)} /> : <input type="text" value={String(get(s, path) ?? '')} onInput={(e) => set(path, e.currentTarget.value)} />}
      {hint && <small>{hint}</small>}
    </label>
  );
}

const SERVICES = [
  { id: 'paystack', label: 'Paystack', note: 'Mobile Money and card, with automatic monthly giving.', keys: ['PAYSTACK_SECRET_KEY'], hook: '/api/paystack/webhook' },
  { id: 'flutterwave', label: 'Flutterwave', note: 'Mobile Money and card. Gifts are one-off.', keys: ['FLUTTERWAVE_SECRET_KEY', 'FLUTTERWAVE_WEBHOOK_HASH'], hook: '/api/payments/flutterwave' },
  { id: 'hubtel', label: 'Hubtel', note: 'Mobile Money and card through Hubtel checkout. Gifts are one-off.', keys: ['HUBTEL_CLIENT_ID', 'HUBTEL_CLIENT_SECRET', 'HUBTEL_MERCHANT_ACCOUNT'], hook: '' },
  { id: 'link', label: 'Payment link', note: 'Send donors to any payment page you already have, e.g. a Paystack, Hubtel or Flutterwave payment page. No keys needed.', keys: [], hook: '' },
  { id: 'manual', label: 'Transfers only', note: 'No online checkout. Donors see your MoMo, bank and PayPal details below.', keys: [], hook: '' },
] as const;

type Ready = { ready: Record<string, boolean>; webhookToken: boolean } | null;

function PaymentService({ s, set }: { s: S; set: (p: string, v: unknown) => void }) {
  const [status, setStatus] = useState<Ready>(null);
  useEffect(() => { fetch('/api/payments/status').then((r) => r.json()).then(setStatus).catch(() => setStatus(null)); }, []);
  const current = String(s.donate?.provider ?? 'paystack');
  const svc = SERVICES.find((x) => x.id === current) ?? SERVICES[0];
  const ok = status ? (svc.keys.length ? status.ready[svc.id] : true) : null;
  const site = typeof location !== 'undefined' ? location.origin : '';
  return (
    <div class="fld wide pay">
      <span>Payment service</span>
      <div class="pay-opts" role="radiogroup" aria-label="Payment service">
        {SERVICES.map((x) => (
          <label class={'pay-opt' + (current === x.id ? ' on' : '')}>
            <input type="radio" name="pay-service" checked={current === x.id} onChange={() => set('donate.provider', x.id)} />
            <b>{x.label}{status && x.keys.length > 0 && <em class={status.ready[x.id] ? 'ok' : 'no'}>{status.ready[x.id] ? 'Keys added' : 'Keys missing'}</em>}</b>
            <small>{x.note}</small>
          </label>
        ))}
      </div>
      {current === 'link' && (
        <label class="fld"><span>Payment page link</span>
          <input type="url" placeholder="https://paystack.shop/pay/your-page" value={String(s.donate?.paymentLink ?? '')} onInput={(e) => set('donate.paymentLink', e.currentTarget.value.trim())} />
          <small>Must start with https://. Donors are sent here after filling in the form, and you get an email for each one.</small>
        </label>
      )}
      {svc.keys.length > 0 && (
        <div class={'pay-help' + (ok === false ? ' warn' : '')}>
          {ok === false
            ? <p><strong>{svc.label} isn’t ready yet.</strong> Until its keys are added, gifts are saved as pledges and donors are emailed how to finish.</p>
            : ok ? <p><strong>{svc.label} is ready.</strong> Card and Mobile Money gifts go straight to the foundation’s {svc.label} account.</p> : null}
          <p>In Vercel → this project → Settings → Environment Variables, add: {svc.keys.map((k, i) => <><code>{k}</code>{i < svc.keys.length - 1 ? ', ' : ''}</>)}{status && !status.webhookToken && <>, and <code>DONATION_WEBHOOK_TOKEN</code></>}. Then redeploy.</p>
          {svc.hook && <p>In your {svc.label} dashboard, set the webhook URL to <code>{site}{svc.hook}</code>{svc.id === 'flutterwave' && <> and use the same secret hash as <code>FLUTTERWAVE_WEBHOOK_HASH</code></>}.</p>}
        </div>
      )}
    </div>
  );
}

export function Settings() {
  const [s, setS] = useState<S | null>(null);
  const [busy, setBusy] = useState(false);
  const [updated, setUpdated] = useState('');
  useEffect(() => {
    sb.from('site_settings').select('data,updated_at').eq('id', 1).single().then(({ data, error }) => {
      if (error) { toast(errText(error), 'error'); setS({}); return; }
      setS(data.data); setUpdated(data.updated_at);
    });
  }, []);
  if (!s) return <Spinner />;
  const set = (p: string, v: unknown) => setS((cur) => setIn(cur!, p, v));

  async function save(e: Event) {
    e.preventDefault(); setBusy(true);
    // Keep page text saved from the Page text screen
    const { data: fresh } = await sb.from('site_settings').select('data').eq('id', 1).single();
    const clean = { ...s, pages: fresh?.data?.pages ?? s!.pages, donate: { ...s!.donate, amounts: (s!.donate?.amounts ?? []).map(Number).filter((n: number) => n > 0) } };
    const { data, error } = await sb.from('site_settings').update({ data: clean }).eq('id', 1).select('updated_at').single();
    setBusy(false);
    if (error) return toast(errText(error), 'error');
    setUpdated(data.updated_at); toast('Settings saved. The site updates within a minute.');
  }

  const stats: { value: string; label: string }[] = s.stats ?? [];
  const partners: { name: string; logo?: string; url?: string }[] = (s.partners ?? []).map((p: any) => (typeof p === 'string' ? { name: p, logo: '', url: '' } : p));
  const testimonials: { quote: string; name: string; role?: string; photo?: string }[] = s.testimonials ?? [];
  const layout = s.homeLayout === 'story' ? 'story' : 'classic';

  return (
    <form class="page settings" onSubmit={save}>
      <header class="page-head">
        <div><h1>Site settings</h1><p class="muted">{updated ? `Last saved ${when(updated)}` : ''}</p></div>
        <div class="head-actions"><button class="b primary" disabled={busy}>{busy ? 'Saving…' : 'Save settings'}</button></div>
      </header>

      <section class="panel"><h2>Home page layout</h2>
        <p class="muted">Pick how the home page looks. Both use the same content. Preview before you switch.</p>
        <div class="layouts">
          {(['classic', 'story'] as const).map((k) => (
            <label class={`layout-opt ${layout === k ? 'on' : ''}`}>
              <input type="radio" name="layout" checked={layout === k} onChange={() => set('homeLayout', k)} />
              <span class={`thumb-layout ${k}`} aria-hidden="true"><i /><i /><i /></span>
              <b>{k === 'classic' ? 'Classic' : 'Story'}</b>
              <small>{k === 'classic' ? 'Headline beside an arched photo, projects as large rows' : 'Full-width photo hero, project cards and photo tiles'}</small>
              <a href={`/preview/${k}`} target="_blank" rel="noopener" onClick={(e) => e.stopPropagation()}>Preview<Icon name="external" size={14} /></a>
            </label>
          ))}
        </div>
        <div class="form-grid" style="margin-top:1.25rem">
          <label class="fld"><span>Projects shown on the home page</span>
            <select value={String(s.homeProjects ?? 2)} onChange={(e) => set('homeProjects', Number(e.currentTarget.value))}>{[1, 2, 3, 4, 5, 6].map((n) => <option value={n}>{n}</option>)}</select>
            <small>The Story layout always shows at least 3.</small>
          </label>
          <div class="fld"><span>Impact numbers</span>
            <label class="switch"><input type="checkbox" checked={s.showStats !== false} onChange={(e) => set('showStats', e.currentTarget.checked)} /><span /><b>{s.showStats !== false ? 'Shown' : 'Hidden'}</b></label>
            <small>Hide them until you’ve confirmed the figures.</small>
          </div>
        </div>
      </section>

      <section class="panel"><h2>Home page hero</h2>
        <div class="form-grid">
          <Text s={s} set={set} path="hero.eyebrow" label="Small line above the headline" />
          <Text s={s} set={set} path="hero.title" label="Headline" />
          <Text s={s} set={set} path="hero.subtitle" label="Introduction" area />
          <div class="fld wide"><span>Hero photo</span><ImageField value={s.hero?.image ?? ''} onChange={(v) => set('hero.image', v)} folder="site" label="Hero photo" /></div>
        </div>
      </section>

      <section class="panel"><h2>Contact details</h2>
        <div class="form-grid">
          <Text s={s} set={set} path="email" label="Email" />
          <Text s={s} set={set} path="phone" label="Phone" />
          <Text s={s} set={set} path="whatsapp" label="WhatsApp number" hint="With country code, e.g. +233 20 000 0000" />
          <Text s={s} set={set} path="location" label="Location" />
          <Text s={s} set={set} path="linkHub" label="Link hub" hint="Your bio.link or Linktree page" />
          <Text s={s} set={set} path="tagline" label="Footer tagline" />
          <Text s={s} set={set} path="description" label="Description for Google and link previews" area />
        </div>
      </section>

      <section class="panel"><h2>Social media</h2>
        <p class="muted">Each link you add shows as an icon in the footer of every page. WhatsApp and your link hub (from Contact details) are added automatically.</p>
        <div class="form-grid">
          {(['facebook', 'instagram', 'tiktok', 'youtube', 'x', 'linkedin', 'threads'] as const).map((k) => <Text s={s} set={set} path={`socials.${k}`} label={{ facebook: 'Facebook', instagram: 'Instagram', tiktok: 'TikTok', youtube: 'YouTube', x: 'X (Twitter)', linkedin: 'LinkedIn', threads: 'Threads' }[k]} hint="Full link, e.g. https://www.instagram.com/yourpage" />)}
        </div>
      </section>

      <section class="panel"><h2>Impact numbers</h2>
        <p class="muted">Shown on the home and about pages. Only use real figures.</p>
        <div class="rows">
          {stats.map((x, i) => (
            <div class="row-edit">
              <input aria-label="Number" value={x.value} onInput={(e) => set('stats', stats.map((y, j) => (j === i ? { ...y, value: e.currentTarget.value } : y)))} placeholder="2,400+" />
              <input aria-label="Label" value={x.label} onInput={(e) => set('stats', stats.map((y, j) => (j === i ? { ...y, label: e.currentTarget.value } : y)))} placeholder="Youth reached" />
              <button type="button" class="icon-b" aria-label="Remove" onClick={() => set('stats', stats.filter((_, j) => j !== i))}><Icon name="trash" /></button>
            </div>
          ))}
          <button type="button" class="b ghost" onClick={() => set('stats', [...stats, { value: '', label: '' }])}><Icon name="plus" />Add a number</button>
        </div>
      </section>

      <section class="panel"><h2>Partners</h2>
        <p class="muted">Upload a logo to show it on the home page; without one, the name is shown. Logos turn to colour on hover.</p>
        <div class="list-edit">
          {partners.map((p, i) => (
            <div class="list-item">
              <div class="list-head"><strong>{p.name || `Partner ${i + 1}`}</strong><button type="button" class="icon-b" aria-label="Remove" onClick={() => set('partners', partners.filter((_, j) => j !== i))}><Icon name="trash" /></button></div>
              <div class="form-grid">
                <label class="fld"><span>Name</span><input value={p.name ?? ''} onInput={(e) => set('partners', partners.map((y, j) => (j === i ? { ...y, name: e.currentTarget.value } : y)))} /></label>
                <label class="fld"><span>Website <small>(optional)</small></span><input value={p.url ?? ''} placeholder="https://" onInput={(e) => set('partners', partners.map((y, j) => (j === i ? { ...y, url: e.currentTarget.value.trim() } : y)))} /></label>
                <div class="fld wide"><span>Logo</span><ImageField value={p.logo ?? ''} onChange={(v) => set('partners', partners.map((y, j) => (j === i ? { ...y, logo: v } : y)))} folder="partners" label="Partner logo" /></div>
              </div>
            </div>
          ))}
          <button type="button" class="b ghost" onClick={() => set('partners', [...partners, { name: '', logo: '', url: '' }])}><Icon name="plus" />Add a partner</button>
        </div>
      </section>

      <section class="panel"><h2>Testimonials</h2>
        <p class="muted">Real words from volunteers, parents, partners or donors, shared with their permission. The section stays hidden until you add one.</p>
        <div class="list-edit">
          {testimonials.map((q, i) => (
            <div class="list-item">
              <div class="list-head"><strong>{q.name || `Testimonial ${i + 1}`}</strong><button type="button" class="icon-b" aria-label="Remove" onClick={() => set('testimonials', testimonials.filter((_, j) => j !== i))}><Icon name="trash" /></button></div>
              <div class="form-grid">
                <label class="fld wide"><span>Quote</span><textarea rows={3} value={q.quote ?? ''} onInput={(e) => set('testimonials', testimonials.map((y, j) => (j === i ? { ...y, quote: e.currentTarget.value } : y)))} /></label>
                <label class="fld"><span>Name</span><input value={q.name ?? ''} onInput={(e) => set('testimonials', testimonials.map((y, j) => (j === i ? { ...y, name: e.currentTarget.value } : y)))} /></label>
                <label class="fld"><span>Who they are <small>(optional)</small></span><input value={q.role ?? ''} placeholder="Volunteer, Kumasi" onInput={(e) => set('testimonials', testimonials.map((y, j) => (j === i ? { ...y, role: e.currentTarget.value } : y)))} /></label>
                <div class="fld wide"><span>Photo <small>(optional)</small></span><ImageField value={q.photo ?? ''} onChange={(v) => set('testimonials', testimonials.map((y, j) => (j === i ? { ...y, photo: v } : y)))} folder="testimonials" label="Photo" /></div>
              </div>
            </div>
          ))}
          <button type="button" class="b ghost" onClick={() => set('testimonials', [...testimonials, { quote: '', name: '', role: '', photo: '' }])}><Icon name="plus" />Add a testimonial</button>
        </div>
      </section>

      <section class="panel"><h2>Donations</h2>
        <p class="muted">Choose who takes card and Mobile Money gifts. You can switch at any time: the donate page updates within a minute. PayPal and transfer details below are optional.</p>
        <div class="form-grid">
          <PaymentService s={s} set={set} />
          <label class="fld wide"><span>Amount buttons (₵)</span>
            <input type="text" value={(s.donate?.amounts ?? []).join(', ')} onInput={(e) => set('donate.amounts', e.currentTarget.value.split(/[,\s]+/).filter(Boolean))} />
            <small>Separate with commas, e.g. 50, 100, 250, 500, 1000</small>
          </label>
          <Text s={s} set={set} path="donate.paypalLink" label="PayPal link" hint="Adds a PayPal option for donors abroad" />
          <Text s={s} set={set} path="donate.bank.name" label="Bank name" />
          <Text s={s} set={set} path="donate.bank.accountName" label="Bank account name" />
          <Text s={s} set={set} path="donate.bank.account" label="Bank account number" />
          <Text s={s} set={set} path="donate.momo.network" label="MoMo network" />
          <Text s={s} set={set} path="donate.momo.number" label="MoMo number" />
          <Text s={s} set={set} path="donate.momo.name" label="MoMo account name" />
        </div>
      </section>

      <section class="panel"><h2>Gallery video</h2>
        <div class="form-grid">
          <div class="fld wide"><span>Event highlight video (MP4)</span><ImageField value={s.video?.src ?? ''} onChange={(v) => set('video.src', v)} folder="video" label="Video" /></div>
          <div class="fld wide"><span>Video cover image</span><ImageField value={s.video?.poster ?? ''} onChange={(v) => set('video.poster', v)} folder="video" label="Video cover" /></div>
        </div>
      </section>
      <div class="save-bar"><button class="b primary big" disabled={busy}>{busy ? 'Saving…' : 'Save settings'}</button></div>
    </form>
  );
}

export function Admins({ me }: { me: string }) {
  const [list, setList] = useState<{ email: string; added_at: string }[] | null>(null);
  const [active, setActive] = useState<string[]>([]);
  const [email, setEmail] = useState('');
  const load = async () => {
    const [{ data, error }, { data: a }] = await Promise.all([
      sb.from('admin_allowlist').select('*').order('added_at'),
      sb.from('admins').select('email'),
    ]);
    if (error) toast(errText(error), 'error');
    setList(data ?? []); setActive((a ?? []).map((x) => String(x.email).toLowerCase()));
  };
  useEffect(() => { load(); }, []);
  async function add(e: Event) {
    e.preventDefault();
    const v = email.trim().toLowerCase(); if (!v) return;
    const { error } = await sb.from('admin_allowlist').insert({ email: v });
    if (error) return toast(errText(error), 'error');
    setEmail(''); toast('Added. They can now create an account at /admin.'); load();
  }
  async function remove(v: string) {
    if (v.toLowerCase() === me.toLowerCase()) return toast('You can’t remove yourself.', 'error');
    if (!confirm(`Remove ${v}? They lose access to the dashboard immediately.`)) return;
    const { error } = await sb.from('admin_allowlist').delete().eq('email', v);
    if (error) return toast(errText(error), 'error');
    toast('Access removed'); load();
  }
  return (
    <div class="page">
      <header class="page-head"><div><h1>Team access</h1><p class="muted">People who can sign in to this dashboard.</p></div></header>
      <section class="panel">
        <form class="add-admin" onSubmit={add}>
          <input type="email" required placeholder="name@example.com" value={email} onInput={(e) => setEmail(e.currentTarget.value)} aria-label="Email to give access" />
          <button class="b primary"><Icon name="plus" />Give access</button>
        </form>
        {list === null ? <Spinner /> : (
          <ul class="admins">
            {list.map((a) => (
              <li><div><strong>{a.email}</strong><span class="muted">{active.includes(String(a.email).toLowerCase()) ? 'Has an account' : 'Invited: needs to create an account at /admin'}</span></div>
                {String(a.email).toLowerCase() !== me.toLowerCase() ? <button class="b ghost sm" onClick={() => remove(a.email)}>Remove</button> : <span class="pill s-active">You</span>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
