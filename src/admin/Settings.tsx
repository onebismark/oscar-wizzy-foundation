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
  const partners: string[] = s.partners ?? [];

  return (
    <form class="page settings" onSubmit={save}>
      <header class="page-head">
        <div><h1>Site settings</h1><p class="muted">{updated ? `Last saved ${when(updated)}` : ''}</p></div>
        <div class="head-actions"><button class="b primary" disabled={busy}>{busy ? 'Saving…' : 'Save settings'}</button></div>
      </header>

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
        <div class="form-grid">
          {['facebook', 'instagram', 'tiktok', 'youtube', 'x'].map((k) => <Text s={s} set={set} path={`socials.${k}`} label={k === 'x' ? 'X (Twitter)' : k[0].toUpperCase() + k.slice(1)} />)}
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
        <div class="rows">
          {partners.map((p, i) => (
            <div class="row-edit one">
              <input aria-label="Partner name" value={p} onInput={(e) => set('partners', partners.map((y, j) => (j === i ? e.currentTarget.value : y)))} />
              <button type="button" class="icon-b" aria-label="Remove" onClick={() => set('partners', partners.filter((_, j) => j !== i))}><Icon name="trash" /></button>
            </div>
          ))}
          <button type="button" class="b ghost" onClick={() => set('partners', [...partners, ''])}><Icon name="plus" />Add a partner</button>
        </div>
      </section>

      <section class="panel"><h2>Donations</h2>
        <p class="muted">Card and Mobile Money checkout is handled by Paystack once its key is added in Vercel. PayPal and transfer details below are optional.</p>
        <div class="form-grid">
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
