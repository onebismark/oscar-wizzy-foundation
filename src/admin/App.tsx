import { useEffect, useState } from 'preact/hooks';
import type { Session } from '@supabase/supabase-js';
import { configured, sb } from './sb';
import { contents, inboxes } from './config';
import { Inbox } from './Inbox';
import { Content } from './Content';
import { Admins, Settings } from './Settings';
import { PageText } from './PageText';
import { Login } from './Login';
import { Icon, Spinner, Toasts, money, when } from './ui';

const NAV = [
  { group: 'Overview', items: [{ id: 'overview', label: 'Dashboard', icon: 'home' }] },
  { group: 'Inbox', items: [
    { id: 'donations', label: 'Donations', icon: 'heart' }, { id: 'volunteers', label: 'Volunteers', icon: 'users' },
    { id: 'partnerships', label: 'Partnerships', icon: 'handshake' }, { id: 'messages', label: 'Messages', icon: 'mail' },
    { id: 'subscribers', label: 'Subscribers', icon: 'rss' },
  ] },
  { group: 'Website', items: [
    { id: 'projects', label: 'Projects', icon: 'folder' }, { id: 'news', label: 'News', icon: 'news' },
    { id: 'gallery', label: 'Gallery', icon: 'image' }, { id: 'team', label: 'Team', icon: 'team' },
    { id: 'pagetext', label: 'Page text', icon: 'text' },
  ] },
  { group: 'Manage', items: [{ id: 'settings', label: 'Site settings', icon: 'settings' }, { id: 'access', label: 'Team access', icon: 'shield' }] },
];
const ALL = NAV.flatMap((g) => g.items.map((i) => i.id));
const route = () => { const h = location.hash.replace(/^#\/?/, ''); return ALL.includes(h) ? h : 'overview'; };

function Overview({ go }: { go: (id: string) => void }) {
  const [d, setD] = useState<any>(null);
  useEffect(() => {
    (async () => {
      const count = (t: string, status?: string) => { let q = sb.from(t).select('id', { count: 'exact', head: true }); if (status) q = q.eq('status', status); return q.then((r) => r.count ?? 0); };
      const [newVol, newPart, newMsg, subs, paid, recent] = await Promise.all([
        count('volunteers', 'new'), count('partnerships', 'new'), count('contact_messages', 'new'), count('newsletter_subscribers', 'subscribed'),
        sb.from('donations').select('amount,created_at').eq('status', 'paid').then((r) => r.data ?? []),
        sb.from('donations').select('id,name,amount,status,created_at,anonymous,frequency').order('created_at', { ascending: false }).limit(6).then((r) => r.data ?? []),
      ]);
      const month = new Date(); month.setDate(1); month.setHours(0, 0, 0, 0);
      const total = paid.reduce((a: number, r: any) => a + Number(r.amount), 0);
      const thisMonth = paid.filter((r: any) => new Date(r.created_at) >= month).reduce((a: number, r: any) => a + Number(r.amount), 0);
      setD({ newVol, newPart, newMsg, subs, total, thisMonth, gifts: paid.length, recent });
    })();
  }, []);
  if (!d) return <Spinner />;
  const tiles = [
    { label: 'Raised in total', value: money(d.total), sub: `${d.gifts} paid ${d.gifts === 1 ? 'gift' : 'gifts'}`, to: 'donations', main: true },
    { label: 'This month', value: money(d.thisMonth), to: 'donations' },
    { label: 'New volunteers', value: d.newVol, to: 'volunteers' },
    { label: 'New partnership enquiries', value: d.newPart, to: 'partnerships' },
    { label: 'Unread messages', value: d.newMsg, to: 'messages' },
    { label: 'Newsletter subscribers', value: d.subs, to: 'subscribers' },
  ];
  return (
    <div class="page">
      <header class="page-head"><div><h1>Dashboard</h1><p class="muted">What’s happening across the foundation.</p></div>
        <div class="head-actions"><a class="b" href="/" target="_blank" rel="noopener"><Icon name="external" />Open website</a></div></header>
      <div class="tiles">{tiles.map((t) => <button class={`tile ${t.main ? 'main' : ''}`} onClick={() => go(t.to)}><span>{t.label}</span><strong>{t.value}</strong>{t.sub && <small>{t.sub}</small>}</button>)}</div>
      <section class="panel">
        <div class="panel-head"><h2>Latest donations</h2><button class="linkish" onClick={() => go('donations')}>See all</button></div>
        {d.recent.length === 0 ? <p class="muted">No donations yet. They’ll show up here as soon as someone gives.</p> : (
          <ul class="recent">{d.recent.map((r: any) => <li><span>{r.name}{r.anonymous ? ' (private)' : ''}</span><span class="muted">{when(r.created_at)}</span><strong>{money(r.amount)}{r.frequency === 'monthly' ? '/mo' : ''}</strong><span class={`pill s-${r.status}`}>{r.status}</span></li>)}</ul>
        )}
      </section>
    </div>
  );
}

export default function App() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [admin, setAdmin] = useState<boolean | null>(null);
  const [view, setView] = useState(route());
  const [menu, setMenu] = useState(false);
  const [recovery, setRecovery] = useState(location.hash.includes('reset'));

  useEffect(() => {
    sb.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = sb.auth.onAuthStateChange((event, s) => { if (event === 'PASSWORD_RECOVERY') setRecovery(true); setSession(s); });
    const onHash = () => { setView(route()); setMenu(false); };
    addEventListener('hashchange', onHash);
    return () => { data.subscription.unsubscribe(); removeEventListener('hashchange', onHash); };
  }, []);
  useEffect(() => {
    if (!session) { setAdmin(null); return; }
    sb.rpc('is_admin').then(({ data }) => setAdmin(Boolean(data)));
  }, [session?.user.id]);
  useEffect(() => { document.title = `${NAV.flatMap((g) => g.items).find((i) => i.id === view)?.label ?? 'Admin'} | OWF Admin`; }, [view]);

  if (!configured) return (
    <div class="center"><div class="login-card">
      <h1>Almost ready</h1>
      <p class="muted">The dashboard isn’t connected to its database yet. Add <code>PUBLIC_SUPABASE_URL</code> and <code>PUBLIC_SUPABASE_PUBLISHABLE_KEY</code> in Vercel, then redeploy.</p>
      <a class="b" href="/">Back to website</a>
    </div></div>
  );
  if (session === undefined) return <div class="center"><Spinner /></div>;
  if (recovery && session) return <><Login mode="newpass" onDone={() => setRecovery(false)} /><Toasts /></>;
  if (!session) return <><Login /><Toasts /></>;
  if (admin === null) return <div class="center"><Spinner /></div>;
  if (!admin) return (
    <div class="center"><div class="login-card">
      <h1>No access yet</h1>
      <p class="muted">{session.user.email} isn’t on the foundation’s admin list. Ask an existing admin to add you under Team access.</p>
      <button class="b" onClick={() => sb.auth.signOut()}><Icon name="logout" />Sign out</button>
    </div></div>
  );

  const go = (id: string) => { location.hash = `/${id}`; };
  const inbox = inboxes.find((i) => i.id === view);
  const content = contents.find((c) => c.id === view);

  return (
    <div class={`shell ${menu ? 'menu-open' : ''}`}>
      <aside class="side">
        <a class="side-brand" href="#/overview"><img src="/logo-mark.png" alt="" width="40" height="40" /><span>Oscar Wizzy<small>Admin</small></span></a>
        <nav>
          {NAV.map((g) => (
            <div class="side-group"><p>{g.group}</p>
              {g.items.map((i) => <a href={`#/${i.id}`} aria-current={view === i.id ? 'page' : undefined}><Icon name={i.icon} />{i.label}</a>)}
            </div>
          ))}
        </nav>
        <div class="side-foot">
          <a href="/" target="_blank" rel="noopener"><Icon name="external" />View website</a>
          <button onClick={() => sb.auth.signOut()}><Icon name="logout" />Sign out</button>
          <p class="me">{session.user.email}</p>
        </div>
      </aside>
      <div class="scrim" onClick={() => setMenu(false)} />
      <div class="main">
        <div class="topbar">
          <button class="icon-b" onClick={() => setMenu(true)} aria-label="Open menu"><Icon name="menu" /></button>
          <span>Oscar Wizzy Admin</span>
          <a class="icon-b" href="/" aria-label="View website"><Icon name="external" /></a>
        </div>
        {view === 'overview' && <Overview go={go} />}
        {inbox && <Inbox cfg={inbox} />}
        {content && <Content cfg={content} />}
        {view === 'settings' && <Settings />}
        {view === 'pagetext' && <PageText />}
        {view === 'access' && <Admins me={session.user.email ?? ''} />}
      </div>
      <Toasts />
    </div>
  );
}
