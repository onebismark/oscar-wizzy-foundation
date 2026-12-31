// Default wording for every page. Admins can override any of it from
// Admin → Page text; whatever they leave empty falls back to these defaults.

export const DEFAULT_PAGES = {
  home: {
    primaryCta: 'Donate',
    secondaryCta: 'Volunteer with us',
    projectsHeading: 'Where your support goes',
    missionLabel: 'Our mission',
    missionText: 'To bring hope and practical support to orphans, widows, the elderly, young people and the underprivileged, through outreach, education and community programmes that create lasting change.',
    missionImage: '/images/community-group.jpg',
    missionButton: 'Read our story',
    waysHeading: 'Three ways to stand with people in need',
    ways: [
      { title: 'Give', text: 'Mobile Money, card or PayPal. Every gift goes into meals, supplies and care at our outreaches.', cta: 'Donate' },
      { title: 'Volunteer', text: 'Cook, serve, mentor, photograph, organise. Join us at the next outreach, or help remotely from anywhere.', cta: 'Apply to volunteer' },
      { title: 'Partner', text: 'Businesses, churches, schools and community groups: sponsor an outreach or bring a programme to your community.', cta: 'Become a partner' },
    ],
    newsHeading: 'Latest from the field',
    partnersLabel: 'Partner foundations',
    testimonialsHeading: 'In their words',
    closingHeading: 'Be part of the next outreach.',
    closingText: 'Give once or monthly, volunteer your time, or bring your organisation alongside ours.',
  },
  about: {
    heading: 'Shining hope, transforming lives.',
    intro: 'The Oscar Wizzy Foundation stands with orphans, widows, the elderly, young people and the underprivileged, in Ghana and wherever help is needed.',
    image: '/images/about-community.jpg',
    storyHeading: 'How it started',
    story: 'The Oscar Wizzy Foundation brings care and practical support to the people who need it most: orphans, widows, the elderly, young people and the underprivileged.\n\nWe work alongside partner foundations. In December 2024, with Tricia\'s Foundation Ghana and the Emmanuel Adu Charity Foundation, we ran an Inter-School Quiz and Menstrual Hygiene Campaign in Adaa, Ankaase, Tuagyankrom and Nsuta in the Ahafo Region.\n\nOn Saturday, 27 December 2025, the same three foundations held a Christmas Dinner and Games with Orphans at Mumslove Rural Orphanage Foundation in Duayaw Nkwanta, Tano North. Orphans, widows and people in need shared a meal and games, and received free health education and screening.\n\nWe go wherever the need is, in Ghana and beyond.',
    mission: 'To bring hope and practical support to orphans, widows, the elderly, young people and the underprivileged, through outreach, education and community programmes that create lasting change.',
    vision: 'A world where no one in need is left without support, starting in our own communities and reaching wherever we are called.',
    valuesHeading: 'What we stand for',
    values: [
      { title: 'Integrity', text: 'Every cedi is used transparently and accounted for. Ask us anytime where your gift went.' },
      { title: 'Empowerment', text: 'We help people build better futures for themselves, not just hand things out.' },
      { title: 'Impact', text: 'We measure success by real change in real communities, and we report it.' },
    ],
    statsHeading: 'Our impact so far',
    teamHeading: 'The people behind it',
    joinHeading: 'Be part of the next outreach.',
  },
  projects: { heading: 'Our outreaches and projects', intro: 'Where we\'ve been and what you can support next.' },
  news: { heading: 'News from the field', intro: 'Outreach days, milestones and the people behind them.' },
  gallery: { heading: 'Moments from our outreach', intro: 'The meals, the games, the people. Tap any photo to see it larger.' },
  getInvolved: {
    heading: 'There’s a place for you here.',
    intro: 'Whether you give time, expertise or partnership, you help bring care and hope to people in need.',
    ways: [
      { title: 'Volunteer', text: 'Give your time and skills on the ground or remotely: outreach days, mentoring, events, media and more.', cta: 'Apply to volunteer', image: '/images/volunteer-serving.jpg' },
      { title: 'Partner', text: 'Organisations, churches, schools and community groups can sponsor outreaches, co-create programmes or give in kind.', cta: 'Become a partner', image: '/images/partnership-team.jpg' },
      { title: 'Give', text: 'The fastest way to make a difference. Give once or monthly by Mobile Money, card or PayPal.', cta: 'Donate', image: '/images/donation-supplies.jpg' },
    ],
    askHeading: 'Questions first?',
    askText: 'Media requests, ideas or anything else, we’re happy to talk.',
  },
  volunteer: { heading: 'Volunteer with us', intro: 'Tell us a little about yourself and how you’d like to help. We reply to every application within a week.', image: '/images/volunteers-team.jpg' },
  partner: { heading: 'Partner with us', intro: 'Businesses, churches, schools and community groups help us reach more people in need. Tell us what you have in mind.', image: '/images/partnership-team.jpg' },
  contact: { heading: 'Get in touch', intro: 'Questions, media requests or ideas. We usually reply within two working days.', image: '/images/volunteers-pair.jpg' },
  donate: {
    heading: 'Your gift brings care and hope.',
    intro: 'Every donation goes to outreaches and programmes for orphans, widows, the elderly and people in need. Give securely in under a minute.',
    image: '/images/feeding-children.jpg',
    impact: [] as { amount: string; text: string }[],
    thanksHeading: 'Thank you. Your gift is on its way.',
  },
  footer: { newsletterHeading: 'Stories from the field, once a month.', newsletterText: 'Outreach photos, project updates and where your gifts went. Unsubscribe any time.' },
  privacy: {
    body: 'When you donate, volunteer, partner, subscribe or contact us, we keep the details you give us (such as your name, email, phone and message) so we can respond, process your gift and send you updates you asked for.\n\n## How we use it\n\n- To process donations and send receipts. Card and Mobile Money payments are handled by our payment provider (such as Paystack, Flutterwave or Hubtel); we never see or store card details.\n- To follow up on volunteer and partnership applications.\n- To send our newsletter, only if you subscribed. Every email lets you unsubscribe.\n\nWe don’t sell or share your information with anyone else. If you donate anonymously, your name is never shown publicly.\n\n## Your choices\n\nTo see, correct or delete what we hold about you, email us.',
  },
};

export type Pages = typeof DEFAULT_PAGES;

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

/** Deep-merges saved text over the defaults. Empty strings and empty lists fall back to the default. */
export function mergePages(saved: unknown): Pages {
  const walk = (def: unknown, val: unknown): unknown => {
    if (Array.isArray(def)) {
      if (!Array.isArray(val) || val.length === 0) return def;
      return val.map((item, i) => (isObj(item) ? walk(def[i] ?? def[0], item) : item));
    }
    if (isObj(def)) {
      const out: Record<string, unknown> = {};
      for (const k of Object.keys(def)) out[k] = walk(def[k], isObj(val) ? val[k] : undefined);
      return out;
    }
    return typeof val === 'string' ? (val.trim() ? val : def) : val ?? def;
  };
  return walk(DEFAULT_PAGES, saved) as Pages;
}
