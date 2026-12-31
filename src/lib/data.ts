import { db } from './supabase';
import fallback from './fallback.json';
import type { GalleryItem, NewsPost, Project, Settings, TeamMember } from './types';
import { mergePages } from './pages';

// Every read falls back to the bundled copy of the content, so the site never
// shows an empty page if the database is unreachable or not configured yet.

async function read<T>(label: string, run: () => PromiseLike<{ data: T | null; error: unknown }>, backup: T): Promise<T> {
  const client = db();
  if (!client) return backup;
  try {
    const { data, error } = await run();
    if (error) throw error;
    return (data ?? backup) as T;
  } catch (err) {
    console.error(`[data] ${label} failed, using fallback`, err);
    return backup;
  }
}

const num = <T extends { raised: unknown; goal: unknown }>(p: T) => ({ ...p, raised: Number(p.raised), goal: Number(p.goal) });

export async function getSettings(): Promise<Settings> {
  const s = await read('settings', () => db()!.from('site_settings').select('data').eq('id', 1).maybeSingle(), { data: fallback.settings });
  // Merge so newly added settings keys always have a value
  const saved = (s as unknown as { data: Partial<Settings> } | null)?.data ?? {};
  const merged = { ...(fallback.settings as unknown as Settings), ...saved } as Settings;
  merged.pages = mergePages(saved.pages);
  // Normalise and default newer settings so older saved data keeps working
  merged.partners = ((merged.partners ?? []) as unknown[]).map((p) => (typeof p === 'string' ? { name: p } : (p as Settings['partners'][number]))).filter((p) => p?.name || p?.logo);
  merged.testimonials = (merged.testimonials ?? []).filter((t) => t?.quote?.trim() && t?.name?.trim());
  merged.homeLayout = merged.homeLayout === 'story' ? 'story' : 'classic';
  merged.showStats = merged.showStats !== false;
  merged.homeProjects = Math.min(6, Math.max(1, Number(merged.homeProjects) || 2));
  merged.socials = merged.socials ?? {};
  const d = (merged.donate ?? {}) as Partial<Settings['donate']>;
  merged.donate = {
    amounts: d.amounts ?? [], paypalLink: d.paypalLink ?? '', paymentLink: /^https:\/\//i.test((d.paymentLink ?? '').trim()) ? (d.paymentLink ?? '').trim() : '',
    provider: (['paystack', 'flutterwave', 'hubtel', 'link', 'manual'] as const).find((x) => x === d.provider) ?? 'paystack',
    bank: { name: '', account: '', accountName: '', ...(d.bank ?? {}) },
    momo: { network: '', number: '', name: '', ...(d.momo ?? {}) },
  };
  return merged;
}

const projectCols = 'id,slug,title,category,status,summary,body,image_url,raised,goal,location,featured,sort';

export async function getProjects(): Promise<Project[]> {
  const rows = await read('projects', () => db()!.from('projects').select(projectCols).eq('published', true).order('sort').order('created_at', { ascending: false }), fallback.projects as unknown as Project[]);
  return rows.map(num) as Project[];
}

export async function getProject(slug: string): Promise<Project | null> {
  const backup = (fallback.projects as unknown as Project[]).find((p) => p.slug === slug) ?? null;
  const row = await read('project', () => db()!.from('projects').select(projectCols).eq('published', true).eq('slug', slug).maybeSingle(), backup);
  return row ? (num(row) as Project) : null;
}

const newsCols = 'id,slug,title,category,excerpt,body,cover_url,published_at,month_only';

export async function getNews(limit?: number): Promise<NewsPost[]> {
  return read('news', () => {
    let q = db()!.from('news_posts').select(newsCols).eq('published', true).order('published_at', { ascending: false });
    if (limit) q = q.limit(limit);
    return q;
  }, (fallback.news as NewsPost[]).slice(0, limit));
}

export async function getPost(slug: string): Promise<NewsPost | null> {
  const backup = (fallback.news as NewsPost[]).find((n) => n.slug === slug) ?? null;
  return read('post', () => db()!.from('news_posts').select(newsCols).eq('published', true).eq('slug', slug).maybeSingle(), backup);
}

export async function getGallery(): Promise<GalleryItem[]> {
  return read('gallery', () => db()!.from('gallery_items').select('id,image_url,caption,alt,wide,sort').eq('published', true).order('sort'), fallback.gallery as GalleryItem[]);
}

export async function getTeam(): Promise<TeamMember[]> {
  return read('team', () => db()!.from('team_members').select('id,name,role,photo_url,bio,sort').eq('published', true).order('sort'), fallback.team as TeamMember[]);
}
