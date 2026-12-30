import { useEffect, useState } from 'preact/hooks';
import { DEFAULT_PAGES, mergePages, type Pages } from '../lib/pages';
import { ImageField } from './Content';
import { sb } from './sb';
import { Icon, Spinner, errText, toast, when } from './ui';

type Kind = 'text' | 'area' | 'image' | 'markdown' | 'list';
interface F { key: string; label: string; kind?: Kind; hint?: string; fixed?: boolean; item?: F[] }
interface Section { id: keyof Pages; title: string; path: string; fields: F[] }

const SECTIONS: Section[] = [
  { id: 'home', title: 'Home page', path: '/', fields: [
    { key: 'primaryCta', label: 'Main button' }, { key: 'secondaryCta', label: 'Second button' },
    { key: 'projectsHeading', label: 'Projects heading' },
    { key: 'missionLabel', label: 'Mission label' }, { key: 'missionText', label: 'Mission statement', kind: 'area' },
    { key: 'missionImage', label: 'Mission background photo', kind: 'image' }, { key: 'missionButton', label: 'Mission button' },
    { key: 'waysHeading', label: 'Ways to help heading' },
    { key: 'ways', label: 'Ways to help', kind: 'list', fixed: true, hint: 'In order: Give, Volunteer, Partner', item: [{ key: 'title', label: 'Title' }, { key: 'text', label: 'Text', kind: 'area' }, { key: 'cta', label: 'Link text' }] },
    { key: 'newsHeading', label: 'News heading' }, { key: 'partnersLabel', label: 'Partners label' },
    { key: 'testimonialsHeading', label: 'Testimonials heading', hint: 'Shown only when you’ve added testimonials in Site settings' },
    { key: 'closingHeading', label: 'Closing call to action (Story layout)' }, { key: 'closingText', label: 'Closing text (Story layout)', kind: 'area' },
  ] },
  { id: 'about', title: 'About page', path: '/about', fields: [
    { key: 'heading', label: 'Headline' }, { key: 'intro', label: 'Introduction', kind: 'area' }, { key: 'image', label: 'Top photo', kind: 'image' },
    { key: 'storyHeading', label: 'Story heading' }, { key: 'story', label: 'Story', kind: 'area', hint: 'Leave a blank line between paragraphs' },
    { key: 'mission', label: 'Mission', kind: 'area' }, { key: 'vision', label: 'Vision', kind: 'area' },
    { key: 'valuesHeading', label: 'Values heading' },
    { key: 'values', label: 'Values', kind: 'list', item: [{ key: 'title', label: 'Value' }, { key: 'text', label: 'Description', kind: 'area' }] },
    { key: 'statsHeading', label: 'Impact numbers heading' }, { key: 'teamHeading', label: 'Team heading' }, { key: 'joinHeading', label: 'Closing call to action' },
  ] },
  { id: 'projects', title: 'Projects page', path: '/projects', fields: [{ key: 'heading', label: 'Headline' }, { key: 'intro', label: 'Introduction', kind: 'area', hint: 'The number of active projects is added automatically' }] },
  { id: 'news', title: 'News page', path: '/news', fields: [{ key: 'heading', label: 'Headline' }, { key: 'intro', label: 'Introduction', kind: 'area' }] },
  { id: 'gallery', title: 'Gallery page', path: '/gallery', fields: [{ key: 'heading', label: 'Headline' }, { key: 'intro', label: 'Introduction', kind: 'area' }] },
  { id: 'getInvolved', title: 'Get involved page', path: '/get-involved', fields: [
    { key: 'heading', label: 'Headline' }, { key: 'intro', label: 'Introduction', kind: 'area' },
    { key: 'ways', label: 'Ways to get involved', kind: 'list', fixed: true, hint: 'In order: Volunteer, Partner, Give', item: [{ key: 'title', label: 'Title' }, { key: 'text', label: 'Text', kind: 'area' }, { key: 'cta', label: 'Button text' }, { key: 'image', label: 'Photo', kind: 'image' }] },
    { key: 'askHeading', label: 'Questions box heading' }, { key: 'askText', label: 'Questions box text', kind: 'area' },
  ] },
  { id: 'volunteer', title: 'Volunteer page', path: '/volunteer', fields: [{ key: 'heading', label: 'Headline' }, { key: 'intro', label: 'Introduction', kind: 'area' }, { key: 'image', label: 'Photo', kind: 'image' }] },
  { id: 'partner', title: 'Partner page', path: '/partner', fields: [{ key: 'heading', label: 'Headline' }, { key: 'intro', label: 'Introduction', kind: 'area' }, { key: 'image', label: 'Photo', kind: 'image' }] },
  { id: 'contact', title: 'Contact page', path: '/contact', fields: [{ key: 'heading', label: 'Headline' }, { key: 'intro', label: 'Introduction', kind: 'area' }, { key: 'image', label: 'Photo', kind: 'image' }] },
  { id: 'donate', title: 'Donate page', path: '/donate', fields: [
    { key: 'heading', label: 'Headline' }, { key: 'intro', label: 'Introduction', kind: 'area' }, { key: 'image', label: 'Photo', kind: 'image' },
    { key: 'impact', label: 'What each amount does', kind: 'list', hint: 'Shown under the amount buttons, e.g. ₵50 serves warm meals to several children', item: [{ key: 'amount', label: 'Amount (₵)' }, { key: 'text', label: 'What it does' }] },
    { key: 'thanksHeading', label: 'Thank-you page headline after a paid gift' },
  ] },
  { id: 'footer', title: 'Footer', path: '/', fields: [{ key: 'newsletterHeading', label: 'Newsletter heading' }, { key: 'newsletterText', label: 'Newsletter text', kind: 'area' }] },
  { id: 'privacy', title: 'Privacy page', path: '/privacy', fields: [{ key: 'body', label: 'Privacy notice', kind: 'markdown', hint: 'Use ## for headings and - for lists. Your contact email is added at the end automatically.' }] },
];

type Any = any;

function Field({ f, value, onChange, folder }: { f: F; value: Any; onChange: (v: Any) => void; folder: string }) {
  if (f.kind === 'image') return <ImageField value={value ?? ''} onChange={onChange} folder={folder} label={f.label} />;
  if (f.kind === 'area') { const v = String(value ?? ''); const rows = Math.min(12, Math.max(3, v.split('\n').length + Math.floor(v.length / 110))); return <textarea rows={rows} value={v} onInput={(e) => onChange(e.currentTarget.value)} />; }
  if (f.kind === 'markdown') return <textarea rows={14} value={value ?? ''} onInput={(e) => onChange(e.currentTarget.value)} />;
  if (f.kind === 'list') {
    const list: Any[] = Array.isArray(value) ? value : [];
    const blank = Object.fromEntries((f.item ?? []).map((i) => [i.key, '']));
    return (
      <div class="list-edit">
        {list.map((item, i) => (
          <div class="list-item">
            <div class="list-head"><strong>{f.fixed ? `${i + 1}. ${item.title || ''}` : `${i + 1}.`}</strong>
              {!f.fixed && <button type="button" class="icon-b" aria-label="Remove" onClick={() => onChange(list.filter((_, j) => j !== i))}><Icon name="trash" /></button>}
            </div>
            <div class="form-grid">
              {(f.item ?? []).map((sub) => (
                <label class={`fld ${sub.kind === 'area' || sub.kind === 'image' ? 'wide' : ''}`}>
                  <span>{sub.label}</span>
                  <Field f={sub} value={item[sub.key]} folder={folder} onChange={(v) => onChange(list.map((x, j) => (j === i ? { ...x, [sub.key]: v } : x)))} />
                </label>
              ))}
            </div>
          </div>
        ))}
        {!f.fixed && <button type="button" class="b ghost" onClick={() => onChange([...list, blank])}><Icon name="plus" />Add</button>}
      </div>
    );
  }
  return <input type="text" value={value ?? ''} onInput={(e) => onChange(e.currentTarget.value)} />;
}

export function PageText() {
  const [data, setData] = useState<Any>(null);
  const [pages, setPages] = useState<Pages | null>(null);
  const [tab, setTab] = useState<keyof Pages>('home');
  const [busy, setBusy] = useState(false);
  const [updated, setUpdated] = useState('');

  useEffect(() => {
    sb.from('site_settings').select('data,updated_at').eq('id', 1).single().then(({ data: row, error }) => {
      if (error) { toast(errText(error), 'error'); return; }
      setData(row.data); setPages(mergePages(row.data?.pages)); setUpdated(row.updated_at);
    });
  }, []);
  if (!pages) return <Spinner />;

  const section = SECTIONS.find((s) => s.id === tab)!;
  const values = pages[tab] as Any;
  const set = (key: string, v: Any) => setPages((p) => ({ ...p!, [tab]: { ...(p![tab] as Any), [key]: v } }));
  const reset = () => {
    if (!confirm(`Restore the original wording for the ${section.title.toLowerCase()}?`)) return;
    setPages((p) => ({ ...p!, [tab]: structuredClone(DEFAULT_PAGES[tab]) }));
  };

  async function save(e: Event) {
    e.preventDefault(); setBusy(true);
    // Re-read so we never overwrite settings saved elsewhere in the meantime
    const { data: fresh } = await sb.from('site_settings').select('data').eq('id', 1).single();
    const next = { ...(fresh?.data ?? data), pages };
    const { data: row, error } = await sb.from('site_settings').update({ data: next }).eq('id', 1).select('updated_at').single();
    setBusy(false);
    if (error) return toast(errText(error), 'error');
    setData(next); setUpdated(row.updated_at); toast('Page text saved. The site updates within a minute.');
  }

  return (
    <form class="page pagetext" onSubmit={save}>
      <header class="page-head">
        <div><h1>Page text</h1><p class="muted">Edit the wording and photos on every page.{updated ? ` Last saved ${when(updated)}.` : ''}</p></div>
        <div class="head-actions"><button class="b primary" disabled={busy}>{busy ? 'Saving…' : 'Save page text'}</button></div>
      </header>
      <div class="pt-layout">
        <nav class="pt-tabs" aria-label="Pages">
          {SECTIONS.map((s) => <button type="button" aria-current={tab === s.id ? 'page' : undefined} onClick={() => setTab(s.id)}>{s.title}</button>)}
        </nav>
        <section class="panel">
          <div class="panel-head">
            <h2>{section.title}</h2>
            <div class="head-actions">
              <a class="b ghost sm" href={section.path} target="_blank" rel="noopener"><Icon name="external" />View page</a>
              <button type="button" class="b ghost sm" onClick={reset}>Restore original</button>
            </div>
          </div>
          <div class="form-grid">
            {section.fields.map((f) => (
              <div class={`fld ${f.kind && f.kind !== 'text' ? 'wide' : ''}`}>
                <span>{f.label}</span>
                <Field f={f} value={values?.[f.key]} onChange={(v) => set(f.key, v)} folder="pages" />
                {f.hint && <small>{f.hint}</small>}
              </div>
            ))}
          </div>
        </section>
      </div>
      <div class="save-bar"><button class="b primary big" disabled={busy}>{busy ? 'Saving…' : 'Save page text'}</button></div>
    </form>
  );
}
