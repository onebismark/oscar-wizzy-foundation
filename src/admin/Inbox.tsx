import { useEffect, useMemo, useState } from 'preact/hooks';
import type { InboxConfig } from './config';
import { sb } from './sb';
import { Empty, Icon, Spinner, Status, csv, errText, money, toast, when } from './ui';

type Row = Record<string, any>;

function cell(v: unknown, kind?: string) {
  if (kind === 'date') return when(v);
  if (kind === 'money') return money(v);
  if (kind === 'list') return Array.isArray(v) ? v.join(', ') : '';
  if (kind === 'bool') return v ? 'Yes' : 'No';
  return v == null || v === '' ? '—' : String(v);
}

export function Inbox({ cfg }: { cfg: InboxConfig }) {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('all');
  const [open, setOpen] = useState<Row | null>(null);

  async function load() {
    setRows(null);
    const { data, error } = await sb.from(cfg.table).select('*').order('created_at', { ascending: false }).limit(1000);
    if (error) { toast(errText(error), 'error'); setRows([]); return; }
    setRows(data ?? []);
  }
  useEffect(() => { setFilter('all'); setQ(''); setOpen(null); load(); }, [cfg.id]);

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return (rows ?? []).filter((r) => (filter === 'all' || r.status === filter) &&
      (!needle || cfg.search.some((k) => String(r[k] ?? '').toLowerCase().includes(needle))));
  }, [rows, q, filter]);

  const counts = useMemo(() => Object.fromEntries(cfg.statuses.map((s) => [s, (rows ?? []).filter((r) => r.status === s).length])), [rows]);
  const paidTotal = cfg.id === 'donations' ? (rows ?? []).filter((r) => r.status === 'paid').reduce((a, r) => a + Number(r.amount), 0) : 0;

  async function setStatus(r: Row, status: string) {
    const { error } = await sb.from(cfg.table).update({ status }).eq('id', r.id);
    if (error) return toast(errText(error), 'error');
    setRows((l) => l!.map((x) => (x.id === r.id ? { ...x, status } : x)));
    setOpen((o) => (o && o.id === r.id ? { ...o, status } : o));
    toast(`Marked as ${status.replace('-', ' ')}`);
  }
  async function remove(r: Row) {
    if (!confirm('Delete this entry permanently? This can’t be undone.')) return;
    const { error } = await sb.from(cfg.table).delete().eq('id', r.id);
    if (error) return toast(errText(error), 'error');
    setRows((l) => l!.filter((x) => x.id !== r.id)); setOpen(null); toast('Deleted');
  }

  return (
    <div class="page">
      <header class="page-head">
        <div>
          <h1>{cfg.title}</h1>
          <p class="muted">{rows ? `${rows.length} total${cfg.id === 'donations' ? ` · ${money(paidTotal)} received` : ''}` : 'Loading…'}</p>
        </div>
        <div class="head-actions">
          <button class="b" onClick={() => csv(shown, cfg.id)} disabled={!shown.length}><Icon name="download" />Export CSV</button>
        </div>
      </header>

      <div class="toolbar">
        <div class="tabs" role="tablist">
          <button role="tab" aria-selected={filter === 'all'} onClick={() => setFilter('all')}>All</button>
          {cfg.statuses.map((s) => <button role="tab" aria-selected={filter === s} onClick={() => setFilter(s)}>{s.replace('-', ' ')} <span class="count">{counts[s] ?? 0}</span></button>)}
        </div>
        <label class="search"><Icon name="search" /><input type="search" placeholder="Search" value={q} onInput={(e) => setQ(e.currentTarget.value)} aria-label={`Search ${cfg.title}`} /></label>
      </div>

      {rows === null ? <Spinner /> : shown.length === 0 ? (
        <Empty title={rows.length ? 'Nothing matches that search.' : `No ${cfg.title.toLowerCase()} yet.`}>
          {!rows.length && <p class="muted">New entries from the website appear here automatically.</p>}
        </Empty>
      ) : (
        <div class="table-wrap">
          <table class="table">
            <thead><tr>{cfg.columns.map((c) => <th>{c.label}</th>)}</tr></thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r.id} onClick={() => setOpen(r)} class={r.status === 'new' ? 'is-new' : ''} tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && setOpen(r)}>
                  {cfg.columns.map((c) => <td data-label={c.label}>{c.kind === 'status' ? <Status value={r[c.key]} /> : cell(r[c.key], c.kind)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {open && (
        <div class="drawer-bg" onClick={(e) => e.target === e.currentTarget && setOpen(null)}>
          <div class="drawer" role="dialog" aria-modal="true" aria-label="Details">
            <header><h2>{open.name || open.organization || open.email}</h2><button class="icon-b" onClick={() => setOpen(null)} aria-label="Close"><Icon name="close" /></button></header>
            <dl class="detail">
              {cfg.detail.map((d) => (open[d.key] !== null && open[d.key] !== '' && open[d.key] !== undefined) && (
                <><dt>{d.label}</dt><dd class={d.kind === 'long' ? 'long' : ''}>{d.key === cfg.emailKey ? <a href={`mailto:${open[d.key]}`}>{open[d.key]}</a> : cell(open[d.key], d.kind)}</dd></>
              ))}
            </dl>
            <div class="drawer-status">
              <p class="lbl">Status</p>
              <div class="seg">{cfg.statuses.map((s) => <button aria-pressed={open.status === s} onClick={() => setStatus(open, s)}>{s.replace('-', ' ')}</button>)}</div>
            </div>
            <footer>
              {open[cfg.emailKey] && <a class="b primary" href={`mailto:${open[cfg.emailKey]}?subject=${encodeURIComponent('Oscar Wizzy Foundation')}`}><Icon name="mail" />Reply by email</a>}
              <button class="b danger" onClick={() => remove(open)}><Icon name="trash" />Delete</button>
            </footer>
          </div>
        </div>
      )}
    </div>
  );
}
