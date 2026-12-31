import { marked } from 'marked';

export const cedi = (n: number) => '₵' + Math.round(n).toLocaleString('en-US');

export const pct = (raised: number, goal: number) => (goal > 0 ? Math.min(100, Math.round((raised / goal) * 100)) : 0);

export const isDone = (p: { status: string; raised: number; goal: number }) => p.status === 'completed' || (p.goal > 0 && p.raised >= p.goal);

export const longDate = (iso: string, monthOnly = false) =>
  new Date(iso + (iso.length === 10 ? 'T00:00:00' : '')).toLocaleDateString('en-GB', monthOnly ? { month: 'long', year: 'numeric' } : { day: 'numeric', month: 'long', year: 'numeric' });

const escapeHtml = (s: string) => s.replace(/&(?![a-z]+;|#\d+;)/gi, '&amp;').replace(/</g, '&lt;');

/** Markdown from the admin, with raw HTML disabled. */
export function md(src: string): string {
  return marked.parse(escapeHtml(src || ''), { async: false, gfm: true, breaks: false }) as string;
}

export const readingTime = (text: string) => Math.max(1, Math.round((text || '').split(/\s+/).length / 220));
