-- Campus RSVP: Milestone 1 Demo Seed Data
-- Run this in the Supabase SQL Editor after supabase/schema.sql.

insert into public.events (
  slug,
  title_en,
  title_hi,
  description_en,
  description_hi,
  category,
  club_name,
  venue,
  is_outdoor,
  latitude,
  longitude,
  starts_at,
  ends_at,
  capacity,
  is_published
)
values
  (
    'demo-sunset-acoustic-lawn',
    '[Demo] Sunset Acoustic Jam on the Main Lawn',
    '[डेमो] मेन लॉन पर सनसेट अकूस्टिक जैम',
    'An outdoor evening acoustic session hosted by the Music & Performing Arts Club. Bring a mat and enjoy live student performances.',
    'म्यूजिक एंड परफॉर्मिंग आर्ट्स क्लब द्वारा आयोजित एक आउटडोर शाम का अकूस्टिक सत्र। चटाई साथ लाएँ और लाइव छात्र प्रस्तुतियों का आनंद लें।',
    'Cultural',
    'Music & Performing Arts Club',
    'Central Campus Main Lawn (Outdoor)',
    true,
    28.5450,
    77.1926,
    (date_trunc('day', now() at time zone 'Asia/Kolkata') + interval '1 day 17 hours 30 minutes') at time zone 'Asia/Kolkata',
    (date_trunc('day', now() at time zone 'Asia/Kolkata') + interval '1 day 19 hours 30 minutes') at time zone 'Asia/Kolkata',
    120,
    true
  ),
  (
    'demo-ai-builders-sprint',
    '[Demo] Campus AI Builders Workshop',
    '[डेमो] कैंपस एआई बिल्डर्स कार्यशाला',
    'Hands-on session on building full-stack web apps with React and PostgreSQL. Laptops required; beginner-friendly.',
    'रिएक्ट और पोस्टग्रेएसक्यूएल के साथ फुल-स्टैक वेब ऐप बनाने पर व्यावहारिक सत्र। लैपटॉप आवश्यक है; शुरुआती लोगों के लिए उपयुक्त।',
    'Tech',
    'Developer Student Club',
    'Innovation Lab, Block B - Room 204',
    false,
    null,
    null,
    (date_trunc('day', now() at time zone 'Asia/Kolkata') + interval '3 days 14 hours') at time zone 'Asia/Kolkata',
    (date_trunc('day', now() at time zone 'Asia/Kolkata') + interval '3 days 17 hours') at time zone 'Asia/Kolkata',
    60,
    true
  ),
  (
    'demo-inter-hostel-badminton',
    '[Demo] Inter-Hostel Badminton Open',
    '[डेमो] अंतर-हॉस्टल बैडमिंटन ओपन',
    'Friendly knockout singles and doubles matches for all students. Rackers and shuttlecocks available at the court desk.',
    'सभी छात्रों के लिए मैत्रीपूर्ण नॉकआउट सिंगल्स और डबल्स मैच। कोर्ट डेस्क पर रैकेट और शटलकॉक उपलब्ध हैं।',
    'Sports',
    'Campus Athletics Council',
    'Indoor Sports Complex, Court 1 & 2',
    false,
    null,
    null,
    (date_trunc('day', now() at time zone 'Asia/Kolkata') + interval '5 days 18 hours') at time zone 'Asia/Kolkata',
    (date_trunc('day', now() at time zone 'Asia/Kolkata') + interval '5 days 21 hours') at time zone 'Asia/Kolkata',
    80,
    true
  )
on conflict (slug) do nothing;
