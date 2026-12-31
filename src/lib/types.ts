export interface Project {
  id: string; slug: string; title: string; category: string; status: 'active' | 'completed';
  summary: string; body: string; image_url: string | null; raised: number; goal: number;
  location: string; featured: boolean; sort: number;
}
export interface NewsPost {
  id: string; slug: string; title: string; category: string; excerpt: string; body: string;
  cover_url: string | null; published_at: string; month_only: boolean;
}
export interface GalleryItem { id: string; image_url: string; caption: string; alt: string; wide: boolean; sort: number }
export interface TeamMember { id: string; name: string; role: string; photo_url: string | null; bio: string; sort: number }
import type { Pages } from './pages';

export const SOCIALS = ['facebook', 'instagram', 'tiktok', 'youtube', 'x', 'linkedin', 'threads'] as const;
export type SocialKey = (typeof SOCIALS)[number];
export interface Partner { name: string; logo?: string; url?: string }
export interface Testimonial { quote: string; name: string; role?: string; photo?: string }

export interface Settings {
  pages: Pages;
  name: string; tagline: string; description: string; email: string; phone: string; whatsapp: string;
  location: string; linkHub: string;
  socials: Partial<Record<SocialKey, string>>;
  homeLayout: 'classic' | 'story';
  showStats: boolean;
  homeProjects: number;
  testimonials: Testimonial[];
  hero: { eyebrow: string; title: string; subtitle: string; image: string };
  stats: { value: string; label: string }[];
  partners: Partner[];
  donate: {
    amounts: number[]; paypalLink: string;
    /** Which payment service takes card and Mobile Money gifts. */
    provider: 'paystack' | 'flutterwave' | 'hubtel' | 'link' | 'manual';
    /** Used when provider is 'link': any hosted payment page. */
    paymentLink: string;
    bank: { name: string; account: string; accountName: string };
    momo: { network: string; number: string; name: string };
  };
  video: { src: string; poster: string };
}
