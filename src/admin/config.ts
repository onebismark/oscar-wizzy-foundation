export type FieldType = 'text' | 'textarea' | 'markdown' | 'number' | 'bool' | 'select' | 'image' | 'date' | 'slug' | 'email';
export interface Field { key: string; label: string; type: FieldType; options?: string[]; required?: boolean; hint?: string; from?: string; wide?: boolean }

export interface ContentConfig {
  id: string; table: string; title: string; singular: string; folder: string; order: [string, boolean][];
  titleKey: string; imageKey?: string; subtitle?: (r: Record<string, any>) => string; fields: Field[]; defaults: Record<string, unknown>;
  publicPath?: (r: Record<string, any>) => string;
}

export interface InboxConfig {
  id: string; table: string; title: string; statuses: string[]; columns: { key: string; label: string; kind?: 'date' | 'money' | 'list' | 'status' | 'bool' }[];
  search: string[]; detail: { key: string; label: string; kind?: 'date' | 'money' | 'list' | 'bool' | 'long' }[]; emailKey: string;
}

export const inboxes: InboxConfig[] = [
  {
    id: 'donations', table: 'donations', title: 'Donations', statuses: ['paid', 'pending', 'pledged', 'failed'], emailKey: 'email',
    columns: [{ key: 'created_at', label: 'Date', kind: 'date' }, { key: 'name', label: 'Donor' }, { key: 'amount', label: 'Amount', kind: 'money' }, { key: 'frequency', label: 'Type' }, { key: 'method', label: 'Method' }, { key: 'status', label: 'Status', kind: 'status' }],
    search: ['name', 'email', 'reference', 'designation'],
    detail: [{ key: 'reference', label: 'Reference' }, { key: 'name', label: 'Name' }, { key: 'email', label: 'Email' }, { key: 'phone', label: 'Phone' }, { key: 'amount', label: 'Amount', kind: 'money' }, { key: 'frequency', label: 'Frequency' }, { key: 'method', label: 'Method' }, { key: 'designation', label: 'Gift to' }, { key: 'anonymous', label: 'Anonymous', kind: 'bool' }, { key: 'paid_at', label: 'Paid at', kind: 'date' }, { key: 'created_at', label: 'Created', kind: 'date' }],
  },
  {
    id: 'volunteers', table: 'volunteers', title: 'Volunteers', statuses: ['new', 'contacted', 'active', 'archived'], emailKey: 'email',
    columns: [{ key: 'created_at', label: 'Date', kind: 'date' }, { key: 'name', label: 'Name' }, { key: 'location', label: 'Location' }, { key: 'interests', label: 'Interests', kind: 'list' }, { key: 'status', label: 'Status', kind: 'status' }],
    search: ['name', 'email', 'location', 'message'],
    detail: [{ key: 'name', label: 'Name' }, { key: 'email', label: 'Email' }, { key: 'phone', label: 'Phone' }, { key: 'location', label: 'Location' }, { key: 'interests', label: 'Interests', kind: 'list' }, { key: 'availability', label: 'Availability' }, { key: 'message', label: 'Message', kind: 'long' }, { key: 'created_at', label: 'Applied', kind: 'date' }],
  },
  {
    id: 'partnerships', table: 'partnerships', title: 'Partnerships', statuses: ['new', 'in-talks', 'partner', 'archived'], emailKey: 'email',
    columns: [{ key: 'created_at', label: 'Date', kind: 'date' }, { key: 'organization', label: 'Organisation' }, { key: 'contact_name', label: 'Contact' }, { key: 'partnership_type', label: 'Type' }, { key: 'status', label: 'Status', kind: 'status' }],
    search: ['organization', 'contact_name', 'email', 'message'],
    detail: [{ key: 'organization', label: 'Organisation' }, { key: 'contact_name', label: 'Contact' }, { key: 'email', label: 'Email' }, { key: 'phone', label: 'Phone' }, { key: 'partnership_type', label: 'Type' }, { key: 'message', label: 'Message', kind: 'long' }, { key: 'created_at', label: 'Received', kind: 'date' }],
  },
  {
    id: 'messages', table: 'contact_messages', title: 'Messages', statuses: ['new', 'read', 'replied', 'archived'], emailKey: 'email',
    columns: [{ key: 'created_at', label: 'Date', kind: 'date' }, { key: 'name', label: 'From' }, { key: 'subject', label: 'Subject' }, { key: 'status', label: 'Status', kind: 'status' }],
    search: ['name', 'email', 'subject', 'message'],
    detail: [{ key: 'name', label: 'From' }, { key: 'email', label: 'Email' }, { key: 'subject', label: 'Subject' }, { key: 'message', label: 'Message', kind: 'long' }, { key: 'created_at', label: 'Received', kind: 'date' }],
  },
  {
    id: 'subscribers', table: 'newsletter_subscribers', title: 'Subscribers', statuses: ['subscribed', 'unsubscribed'], emailKey: 'email',
    columns: [{ key: 'created_at', label: 'Joined', kind: 'date' }, { key: 'email', label: 'Email' }, { key: 'status', label: 'Status', kind: 'status' }],
    search: ['email'],
    detail: [{ key: 'email', label: 'Email' }, { key: 'created_at', label: 'Joined', kind: 'date' }],
  },
];

export const contents: ContentConfig[] = [
  {
    id: 'projects', table: 'projects', title: 'Projects', singular: 'project', folder: 'projects', order: [['sort', true], ['created_at', false]],
    titleKey: 'title', imageKey: 'image_url', subtitle: (r) => `${r.status === 'completed' ? 'Completed' : 'Active'} · ₵${Number(r.raised).toLocaleString()} of ₵${Number(r.goal).toLocaleString()}`,
    publicPath: (r) => `/projects/${r.slug}`,
    defaults: { status: 'active', category: 'Community Development', location: 'Ghana', featured: true, published: true, raised: 0, goal: 0, sort: 10, summary: '', body: '' },
    fields: [
      { key: 'title', label: 'Title', type: 'text', required: true },
      { key: 'slug', label: 'Web address', type: 'slug', from: 'title', required: true, hint: 'Used in the link: /projects/your-text' },
      { key: 'image_url', label: 'Photo', type: 'image', wide: true },
      { key: 'category', label: 'Category', type: 'text', hint: 'e.g. Community Development, Youth Empowerment' },
      { key: 'status', label: 'Status', type: 'select', options: ['active', 'completed'] },
      { key: 'summary', label: 'Short summary', type: 'textarea', required: true, wide: true, hint: 'One or two sentences, shown on cards' },
      { key: 'body', label: 'Full description', type: 'markdown', wide: true },
      { key: 'raised', label: 'Raised so far (₵)', type: 'number' },
      { key: 'goal', label: 'Goal (₵)', type: 'number', hint: 'Leave 0 to hide the progress bar' },
      { key: 'location', label: 'Location', type: 'text' },
      { key: 'sort', label: 'Order', type: 'number', hint: 'Lower numbers show first' },
      { key: 'featured', label: 'Show on the home page', type: 'bool' },
      { key: 'published', label: 'Published', type: 'bool' },
    ],
  },
  {
    id: 'news', table: 'news_posts', title: 'News', singular: 'story', folder: 'news', order: [['published_at', false]],
    titleKey: 'title', imageKey: 'cover_url', subtitle: (r) => `${r.month_only ? String(r.published_at).slice(0, 7) : r.published_at} · ${r.category}${r.published ? '' : ' · Draft'}`,
    publicPath: (r) => `/news/${r.slug}`,
    defaults: { category: 'Update', published: true, published_at: new Date().toISOString().slice(0, 10), month_only: false, excerpt: '', body: '' },
    fields: [
      { key: 'title', label: 'Headline', type: 'text', required: true },
      { key: 'slug', label: 'Web address', type: 'slug', from: 'title', required: true, hint: 'Used in the link: /news/your-text' },
      { key: 'cover_url', label: 'Cover photo', type: 'image', wide: true },
      { key: 'category', label: 'Category', type: 'text', hint: 'e.g. Community, Youth, Outreach' },
      { key: 'published_at', label: 'Date', type: 'date' },
      { key: 'month_only', label: 'Show month and year only', type: 'bool', hint: 'For events without an exact day' },
      { key: 'excerpt', label: 'Summary', type: 'textarea', wide: true },
      { key: 'body', label: 'Story', type: 'markdown', wide: true },
      { key: 'published', label: 'Published', type: 'bool' },
    ],
  },
  {
    id: 'gallery', table: 'gallery_items', title: 'Gallery', singular: 'photo', folder: 'gallery', order: [['sort', true], ['created_at', false]],
    titleKey: 'caption', imageKey: 'image_url', subtitle: (r) => `${r.wide ? 'Wide tile' : 'Standard tile'}${r.published ? '' : ' · Hidden'}`,
    defaults: { caption: '', alt: '', wide: false, published: true, sort: 10 },
    fields: [
      { key: 'image_url', label: 'Photo', type: 'image', required: true, wide: true },
      { key: 'caption', label: 'Caption', type: 'text', wide: true },
      { key: 'alt', label: 'Describe the photo', type: 'text', wide: true, hint: 'For people using screen readers' },
      { key: 'sort', label: 'Order', type: 'number' },
      { key: 'wide', label: 'Wide tile', type: 'bool' },
      { key: 'published', label: 'Show on the site', type: 'bool' },
    ],
  },
  {
    id: 'team', table: 'team_members', title: 'Team', singular: 'person', folder: 'team', order: [['sort', true]],
    titleKey: 'name', imageKey: 'photo_url', subtitle: (r) => r.role,
    defaults: { role: '', bio: '', published: true, sort: 10 },
    fields: [
      { key: 'name', label: 'Name', type: 'text', required: true },
      { key: 'role', label: 'Role', type: 'text' },
      { key: 'photo_url', label: 'Photo', type: 'image', wide: true },
      { key: 'bio', label: 'Short bio', type: 'textarea', wide: true },
      { key: 'sort', label: 'Order', type: 'number' },
      { key: 'published', label: 'Show on the site', type: 'bool' },
    ],
  },
];
