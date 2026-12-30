create policy "admins list media" on storage.objects for select to authenticated using (bucket_id = 'media' and (select public.is_admin()));

-- Add the first admin's email (replace with yours):
-- insert into public.admin_allowlist (email) values ('you@example.com') on conflict do nothing;

insert into public.site_settings (id, data) values (1, '{
  "name": "Oscar Wizzy Foundation",
  "tagline": "Shining hope, transforming lives.",
  "description": "The Oscar Wizzy Foundation is a charity NGO advancing youth empowerment, education and community development across Ghana and the diaspora.",
  "email": "hello@oscarwizzyfoundation.org",
  "phone": "",
  "whatsapp": "",
  "location": "Accra, Ghana",
  "linkHub": "https://oscarwizzy.bio.link/",
  "socials": { "facebook": "", "instagram": "", "tiktok": "", "youtube": "", "x": "" },
  "hero": {
    "eyebrow": "Ghana & the diaspora · Since 2023",
    "title": "Every young person deserves a fair start.",
    "subtitle": "We feed, mentor and educate children and young people across Ghana — and build the communities they grow up in.",
    "image": "/images/feeding-children.jpg"
  },
  "stats": [
    { "value": "2,400+", "label": "Youth reached" },
    { "value": "18", "label": "Communities served" },
    { "value": "120", "label": "Scholarships funded" },
    { "value": "30+", "label": "Volunteers & partners" }
  ],
  "partners": ["Tricia''s Foundation", "EACF GH", "Community Partners", "Local Volunteers", "Diaspora Supporters"],
  "donate": { "amounts": [50, 100, 250, 500, 1000], "paypalLink": "", "bank": { "name": "", "account": "", "accountName": "" }, "momo": { "network": "", "number": "", "name": "" } },
  "video": { "src": "", "poster": "/videos/event-poster.jpg" }
}'::jsonb) on conflict (id) do nothing;

insert into public.projects (slug, title, category, status, summary, body, image_url, raised, goal, location, featured, sort) values
('community-feeding-outreach', 'Community Feeding Outreach', 'Community Development', 'active',
 'Cooking and serving warm, nutritious meals to children and the less-privileged at our community outreach days.',
 E'Hunger makes everything harder — learning, playing, simply getting through the day. At our community outreach days, volunteers cook and serve warm, nutritious meals to children and families who need them most.\n\n## What your support does\n\n- Buys ingredients for hot meals at each outreach\n- Provides drinking water and fruit for children\n- Covers cooking equipment, transport and logistics\n- Brings volunteers together to serve with dignity and care',
 '/images/feeding-children.jpg', 41500, 60000, 'Ghana', true, 1),
('youth-fun-and-games-day', 'Youth Fun & Games Day', 'Youth Empowerment', 'active',
 'Games, mentorship and encouragement that bring young people together and build confidence and belonging.',
 E'Play is powerful. Our fun and games days bring young people together for sport, games and mentorship in a safe, joyful space — building confidence, friendships and a sense of belonging.\n\n## What your support does\n\n- Equipment, prizes and refreshments for each event\n- Mentors and role models who show up for young people\n- Safe, supervised spaces for children to play and grow',
 '/images/fun-day-games.jpg', 18750, 45000, 'Ghana', true, 2),
('relief-and-donation-drive', 'Relief & Donation Drive', 'Community Development', 'completed',
 'Food, drinks and essential supplies distributed to families in need across the community.',
 E'Thanks to our donors and partners, we distributed food, drinks and essential supplies to families in need across the community.\n\nThis drive is complete — thank you to everyone who gave, packed and delivered.',
 '/images/donation-supplies.jpg', 35000, 35000, 'Ghana', true, 3);

insert into public.news_posts (slug, title, category, excerpt, body, cover_url, published_at) values
('community-feeding-outreach-brings-warm-meals', 'Community feeding outreach brings warm meals to children', 'Community',
 'Volunteers cooked and served nutritious meals to children and families at our latest community outreach day.',
 E'Our latest community outreach day brought volunteers, partners and neighbours together to cook and serve warm, nutritious meals to children and families.\n\nBeyond the food, it was a day of conversation, encouragement and joy. Thank you to every volunteer and donor who made it possible.',
 '/images/feeding-children.jpg', '2026-11-20'),
('fun-day-games-spark-joy', 'Fun day games spark joy and confidence in young people', 'Youth',
 'Games, laughter and encouragement helped young people build confidence and a real sense of belonging.',
 E'From relay races to team challenges, our fun and games day gave young people space to play, compete and cheer each other on.\n\nMentors were on hand throughout, and many young people left with new friends and new confidence.',
 '/images/fun-day-games.jpg', '2026-10-18'),
('relief-donation-drive-supports-families', 'Relief & donation drive supports families in need', 'Outreach',
 'Food, drinks and essential supplies were distributed to families across the community.',
 E'Our relief and donation drive delivered food, drinks and essential supplies to families across the community.\n\nThe drive is now complete. Thank you to our partners and donors for standing with us.',
 '/images/donation-supplies.jpg', '2026-09-05');

insert into public.gallery_items (image_url, caption, alt, wide, sort) values
('/images/community-group.jpg', 'Our community, all together', 'Volunteers, staff and community members gathered for a group photo', true, 1),
('/images/feeding-children.jpg', 'Serving warm meals to children', 'Volunteers serving food to children at an outreach', false, 2),
('/images/fun-day-games.jpg', 'Fun & games day', 'Young people playing games at a youth fun day', false, 3),
('/images/volunteer-serving.jpg', 'Volunteers in action', 'A volunteer serving food', false, 4),
('/images/donation-supplies.jpg', 'Relief & donation drive', 'Donated food and supplies ready for distribution', false, 5),
('/images/volunteers-team.jpg', 'Our volunteer team', 'The volunteer team together', false, 6),
('/images/partnership-team.jpg', 'Partnering for impact', 'Foundation team with partners', false, 7),
('/images/volunteers-pair.jpg', 'Shining hope together', 'Two volunteers smiling', false, 8);

insert into public.team_members (name, role, bio, sort) values
('Oscar Wizzy', 'Founder', 'Ghanaian creator who founded the Oscar Wizzy Foundation in 2023 to turn the reach of his platform into real change at home.', 1);
