// Default wording for every page. Admins can override any of it from
// Admin → Page text; whatever they leave empty falls back to these defaults.

export const DEFAULT_PAGES = {
  home: {
    primaryCta: 'Donate',
    secondaryCta: 'Volunteer with us',
    projectsHeading: 'Where your support goes',
    missionLabel: 'Our mission',
    missionText: 'To empower young people through education, skills development and community programmes that create lasting, measurable change.',
    missionImage: '/images/community-group.jpg',
    missionButton: 'Read our story',
    waysHeading: 'Three ways to stand with a young person',
    ways: [
      { title: 'Give', text: 'Mobile Money, card or PayPal. A ₵50 gift serves warm meals to several children at an outreach.', cta: 'Donate' },
      { title: 'Volunteer', text: 'Cook, mentor, photograph, organise. On the ground in Ghana or remotely from anywhere.', cta: 'Apply to volunteer' },
      { title: 'Partner', text: 'Schools, businesses, churches and diaspora groups: co-create a programme or sponsor an outreach.', cta: 'Become a partner' },
    ],
    newsHeading: 'Latest from the field',
    partnersLabel: 'Standing with us',
    testimonialsHeading: 'In their words',
    closingHeading: 'Help a young person take the next step.',
    closingText: 'Give once or monthly, volunteer your time, or bring your organisation alongside ours.',
  },
  about: {
    heading: 'Driven by community, focused on youth.',
    intro: 'The Oscar Wizzy Foundation works across Ghana and the diaspora to expand access to education, build practical skills and strengthen the communities young people grow up in.',
    image: '/images/about-community.jpg',
    storyHeading: 'How it started',
    story: 'The foundation was started in 2023 by Ghanaian creator Oscar Wizzy, who wanted to turn the reach of his platform into real change at home.\n\nIt began with outreach to children who needed a warm meal and someone in their corner. Today it brings together volunteers, partners and supporters across Ghana and the diaspora to run feeding outreaches, youth programmes and community projects.\n\nWe work locally and in the open: with families, schools, churches and fellow charities, and with every programme shaped by the people it serves.',
    mission: 'To empower young people through education, skills development and community programmes that create lasting, measurable change.',
    vision: 'A Ghana and diaspora community where every young person has the support, opportunity and confidence to thrive and give back.',
    valuesHeading: 'What we stand for',
    values: [
      { title: 'Integrity', text: 'Every cedi is used transparently and accounted for. Ask us anytime where your gift went.' },
      { title: 'Empowerment', text: 'We equip young people to build their own futures, not just hand things out.' },
      { title: 'Impact', text: 'We measure success by real change in real communities, and we report it.' },
    ],
    statsHeading: 'Since 2023',
    teamHeading: 'The people behind it',
    joinHeading: 'Be part of the next outreach.',
  },
  projects: { heading: 'Projects you can support', intro: 'From warm meals to games days and relief drives.' },
  news: { heading: 'News from the field', intro: 'Outreach days, milestones and the people behind them.' },
  gallery: { heading: 'Moments from our outreach', intro: 'The meals, the games, the people. Tap any photo to see it larger.' },
  getInvolved: {
    heading: 'There’s a place for you here.',
    intro: 'Whether you give time, expertise or partnership, you help a young person learn and a community grow.',
    ways: [
      { title: 'Volunteer', text: 'Give your time and skills on the ground or remotely: outreach days, mentoring, events, media and more.', cta: 'Apply to volunteer', image: '/images/volunteer-serving.jpg' },
      { title: 'Partner', text: 'Organisations, schools and diaspora groups can co-create programmes, sponsor outreaches or give in kind.', cta: 'Become a partner', image: '/images/partnership-team.jpg' },
      { title: 'Give', text: 'The fastest way to make a difference. Give once or monthly by Mobile Money, card or PayPal.', cta: 'Donate', image: '/images/donation-supplies.jpg' },
    ],
    askHeading: 'Questions first?',
    askText: 'Media requests, ideas or anything else, we’re happy to talk.',
  },
  volunteer: { heading: 'Volunteer with us', intro: 'Tell us a little about yourself and how you’d like to help. We reply to every application within a week.', image: '/images/volunteers-team.jpg' },
  partner: { heading: 'Partner with us', intro: 'Schools, businesses, churches and diaspora groups help us reach more young people. Tell us what you have in mind.', image: '/images/partnership-team.jpg' },
  contact: { heading: 'Get in touch', intro: 'Questions, media requests or ideas. We usually reply within two working days.', image: '/images/volunteers-pair.jpg' },
  donate: {
    heading: 'Your gift feeds, teaches and lifts.',
    intro: 'Every donation goes to feeding outreaches, youth programmes and community projects across Ghana. Give securely in under a minute.',
    image: '/images/feeding-children.jpg',
    impact: [
      { amount: '50', text: 'serves warm meals to several children' },
      { amount: '100', text: 'feeds a family at an outreach' },
      { amount: '250', text: 'funds a youth programme day' },
      { amount: '500', text: 'stocks a relief pack drive' },
      { amount: '1000', text: 'helps fund a whole community outreach' },
    ],
    thanksHeading: 'Thank you. Your gift is on its way.',
  },
  footer: { newsletterHeading: 'Stories from the field, once a month.', newsletterText: 'Outreach photos, project updates and where your gifts went. Unsubscribe any time.' },
  privacy: {
    body: 'When you donate, volunteer, partner, subscribe or contact us, we keep the details you give us (such as your name, email, phone and message) so we can respond, process your gift and send you updates you asked for.\n\n## How we use it\n\n- To process donations and send receipts. Card and Mobile Money payments are handled by Paystack; we never see or store card details.\n- To follow up on volunteer and partnership applications.\n- To send our newsletter, only if you subscribed. Every email lets you unsubscribe.\n\nWe don’t sell or share your information with anyone else. If you donate anonymously, your name is never shown publicly.\n\n## Your choices\n\nTo see, correct or delete what we hold about you, email us.',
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
