import { useEffect, useRef, useState } from 'preact/hooks';
import { marked } from 'marked';
import type { ContentConfig, Field } from './config';
import { sb, upload } from './sb';
import { Empty, Icon, Spinner, errText, slugify, toast } from './ui';

type Row = Record<string, any>;

export function ImageField({ value, onChange, folder, label }: { value: string; onChange: (v: string) => void; folder: string; label: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  async function pick(file?: File) {
    if (!file) return;
    if (file.size > 50 * 1024 * 1024) return toast('That file is over 50 MB.', 'error');
    setBusy(true);
    try { onChange(await upload(file, folder)); toast('Uploaded'); } catch (e) { toast(errText(e), 'error'); } finally { setBusy(false); }
  }
  return (
    <div class="imgfield">
      <div class="imgprev" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); pick(e.dataTransfer?.files?.[0]); }}>
        {value ? (/\.(mp4|webm)(\?|$)/i.test(value) ? <video src={value} muted /> : <img src={value} alt="" />) : <span><Icon name="image" size={28} />Drop a file here</span>}
        {busy && <div class="imgbusy"><div class="spin" /></div>}
      </div>
      <div class="imgctl">
        <button type="button" class="b" onClick={() => input.current?.click()} disabled={busy}><Icon name="upload" />{value ? 'Replace' : 'Upload'}</button>
        {value && <button type="button" class="b ghost" onClick={() => onChange('')}>Remove</button>}
        <input ref={input} type="file" accept="image/*,video/mp4,video/webm" hidden onChange={(e) => pick(e.currentTarget.files?.[0])} aria-label={label} />
      </div>
      <input class="url" type="text" value={value} placeholder="…or paste an image link" onInput={(e) => onChange(e.currentTarget.value.trim())} aria-label={`${label} link`} />
    </div>
  );
}

function Input({ f, value, set, row, folder }: { f: Field; value: any; set: (v: any) => void; row: Row; folder: string }) {
  const [preview, setPreview] = useState(false);
  switch (f.type) {
    case 'textarea': return <textarea rows={3} value={value ?? ''} required={f.required} onInput={(e) => set(e.currentTarget.value)} />;
    case 'markdown': return (
      <div class="md">
        <div class="md-tabs"><button type="button" aria-pressed={!preview} onClick={() => setPreview(false)}>Write</button><button type="button" aria-pressed={preview} onClick={() => setPreview(true)}>Preview</button></div>
        {preview
          ? <div class="md-preview" dangerouslySetInnerHTML={{ __html: marked.parse(String(value ?? '').replace(/</g, '&lt;'), { async: false }) as string }} />
          : <textarea rows={12} value={value ?? ''} onInput={(e) => set(e.currentTarget.value)} placeholder={'Write in plain text. Use ## for a heading and - for a list.'} />}
      </div>
    );
    case 'number': return <input type="number" step="any" min="0" value={value ?? 0} onInput={(e) => set(e.currentTarget.value === '' ? 0 : Number(e.currentTarget.value))} />;
    case 'bool': return <label class="switch"><input type="checkbox" checked={Boolean(value)} onChange={(e) => set(e.currentTarget.checked)} /><span /><b>{value ? 'Yes' : 'No'}</b></label>;
    case 'select': return <select value={value} onChange={(e) => set(e.currentTarget.value)}>{f.options!.map((o) => <option value={o}>{o}</option>)}</select>;
    case 'date': return <input type="date" value={value ?? ''} onInput={(e) => set(e.currentTarget.value)} />;
    case 'image': return <ImageField value={value ?? ''} onChange={set} folder={folder} label={f.label} />;
    case 'slug': return <input type="text" value={value ?? ''} pattern="[a-z0-9]+(-[a-z0-9]+)*" required={f.required} onInput={(e) => set(slugify(e.currentTarget.value))} placeholder={slugify(String(row[f.from!] ?? '')) || 'my-page'} />;
    case 'email': return <input type="email" value={value ?? ''} required={f.required} onInput={(e) => set(e.currentTarget.value)} />;
    default: return <input type="text" value={value ?? ''} required={f.required} onInput={(e) => set(e.currentTarget.value)} />;
  }
}

function Editor({ cfg, row, onClose, onSaved }: { cfg: ContentConfig; row: Row; onClose: () => void; onSaved: (r: Row) => void }) {
  const [draft, setDraft] = useState<Row>(row);
  const [busy, setBusy] = useState(false);
  const isNew = !row.id;
  const slugTouched = useRef(Boolean(row.slug));
  const set = (k: string, v: any) => setDraft((d) => {
    const next = { ...d, [k]: v };
    const slugField = cfg.fields.find((f) => f.type === 'slug');
    if (slugField && k === slugField.key) slugTouched.current = true;
    if (slugField && k === slugField.from && !slugTouched.current) next[slugField.key] = slugify(String(v));
    return next;
  });

  async function save(e: Event) {
    e.preventDefault();
    const missing = cfg.fields.find((f) => f.required && (draft[f.key] === '' || draft[f.key] == null));
    if (missing) return toast(`Add ${missing.label.toLowerCase()} first.`, 'error');
    setBusy(true);
    const payload: Row = {};
    for (const f of cfg.fields) payload[f.key] = f.type === 'image' && !draft[f.key] ? null : draft[f.key];
    const q = isNew ? sb.from(cfg.table).insert(payload).select().single() : sb.from(cfg.table).update(payload).eq('id', row.id).select().single();
    const { data, error } = await q;
    setBusy(false);
    if (error) return toast(errText(error), 'error');
    toast(isNew ? `${cap(cfg.singular)} added. It’s live within a minute.` : 'Saved. Changes are live within a minute.');
    onSaved(data);
  }

  return (
    <form class="editor" onSubmit={save}>
      <header class="page-head">
        <div>
          <button type="button" class="linkish back" onClick={onClose}><Icon name="back" size={16} />All {cfg.title.toLowerCase()}</button>
          <h1>{isNew ? `New ${cfg.singular}` : draft[cfg.titleKey] || `Edit ${cfg.singular}`}</h1>
        </div>
        <div class="head-actions">
          {!isNew && cfg.publicPath && draft.published && <a class="b ghost" href={cfg.publicPath(draft)} target="_blank" rel="noopener"><Icon name="external" />View on site</a>}
          <button class="b primary" disabled={busy}>{busy ? 'Saving…' : isNew ? `Add ${cfg.singular}` : 'Save changes'}</button>
        </div>
      </header>
      <div class="form-grid">
        {cfg.fields.map((f) => (
          <div class={`fld ${f.wide || f.type === 'markdown' || f.type === 'image' ? 'wide' : ''}`}>
            <span>{f.label}{f.required && <em aria-hidden="true"> *</em>}</span>
            <Input f={f} value={draft[f.key]} set={(v) => set(f.key, v)} row={draft} folder={cfg.folder} />
            {f.hint && <small>{f.hint}</small>}
          </div>
        ))}
      </div>
    </form>
  );
}

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

export function Content({ cfg }: { cfg: ContentConfig }) {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [editing, setEditing] = useState<Row | null>(null);

  async function load() {
    setRows(null);
    let q = sb.from(cfg.table).select('*');
    for (const [col, asc] of cfg.order) q = q.order(col, { ascending: asc });
    const { data, error } = await q;
    if (error) { toast(errText(error), 'error'); setRows([]); return; }
    setRows(data ?? []);
  }
  useEffect(() => { setEditing(null); load(); }, [cfg.id]);

  async function remove(r: Row) {
    if (!confirm(`Delete “${r[cfg.titleKey] || cfg.singular}”? It disappears from the website and can’t be undone.`)) return;
    const { error } = await sb.from(cfg.table).delete().eq('id', r.id);
    if (error) return toast(errText(error), 'error');
    setRows((l) => l!.filter((x) => x.id !== r.id)); toast('Deleted');
  }
  async function togglePublish(r: Row) {
    const { error } = await sb.from(cfg.table).update({ published: !r.published }).eq('id', r.id);
    if (error) return toast(errText(error), 'error');
    setRows((l) => l!.map((x) => (x.id === r.id ? { ...x, published: !r.published } : x)));
    toast(r.published ? 'Hidden from the site' : 'Published');
  }

  if (editing) return <Editor cfg={cfg} row={editing} onClose={() => setEditing(null)} onSaved={(saved) => { setRows((l) => { const i = l?.findIndex((x) => x.id === saved.id) ?? -1; return i >= 0 ? l!.map((x) => (x.id === saved.id ? saved : x)) : [saved, ...(l ?? [])]; }); setEditing(null); }} />;

  return (
    <div class="page">
      <header class="page-head">
        <div><h1>{cfg.title}</h1><p class="muted">{rows ? `${rows.length} ${rows.length === 1 ? cfg.singular : cfg.title.toLowerCase()}` : 'Loading…'}</p></div>
        <div class="head-actions"><button class="b primary" onClick={() => setEditing({ ...cfg.defaults })}><Icon name="plus" />New {cfg.singular}</button></div>
      </header>
      {rows === null ? <Spinner /> : rows.length === 0 ? (
        <Empty title={`No ${cfg.title.toLowerCase()} yet.`}><button class="b primary" onClick={() => setEditing({ ...cfg.defaults })}><Icon name="plus" />Add the first {cfg.singular}</button></Empty>
      ) : (
        <ul class="cards">
          {rows.map((r) => (
            <li key={r.id} class={r.published === false ? 'is-hidden' : ''}>
              <button class="card-main" onClick={() => setEditing(r)}>
                <div class="thumb">{cfg.imageKey && r[cfg.imageKey] ? <img src={r[cfg.imageKey]} alt="" loading="lazy" /> : <Icon name="image" size={24} />}</div>
                <div class="card-text"><strong>{r[cfg.titleKey] || 'Untitled'}</strong><span>{cfg.subtitle?.(r)}</span></div>
              </button>
              <div class="card-actions">
                <button class="b ghost sm" onClick={() => togglePublish(r)}>{r.published === false ? 'Publish' : 'Hide'}</button>
                <button class="icon-b" onClick={() => remove(r)} aria-label="Delete"><Icon name="trash" /></button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
