import settings from '../data/settings.json';
import pages from '../data/pages.json';

export { settings, pages };

export const nav = [
  { href: '/about', label: 'About' },
  { href: '/programs', label: 'Programmes' },
  { href: '/events', label: 'Events' },
  { href: '/news', label: 'News' },
  { href: '/gallery', label: 'Gallery' },
  { href: '/get-involved', label: 'Get Involved' },
  { href: '/contact', label: 'Contact' },
];

export const socialLinks = () =>
  Object.entries(settings.socials)
    .filter(([, url]) => Boolean(url))
    .map(([name, url]) => ({ name, url: url as string }));

export const formatDate = (d: Date) =>
  d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

export const whatsappLink = () =>
  settings.whatsapp ? `https://wa.me/${settings.whatsapp.replace(/[^\d]/g, '')}` : '';
