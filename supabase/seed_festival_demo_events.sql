-- Campus RSVP: Additional Festival Demo Events
-- Run this in Supabase Dashboard -> SQL Editor on campus-rsvp.
-- Safe to rerun: uses ON CONFLICT (slug) DO NOTHING.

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
    'demo-campus-photography-walk',
    '[Demo] Campus Photography Walk',
    '[डेमो] कैंपस फोटोग्राफी वॉक',
    'Morning golden-hour photo walk across campus gardens and heritage arches. Open to phone and DSLR photographers.',
    'कैंपस के बगीचों और हेरिटेज आर्च के पास सुबह का गोल्डन-आवर फोटो वॉक। फोन और डीएसएलआर दोनों के लिए खुला।',
    'Cultural',
    'Campus Lens & Media Society',
    'Botanical Walkway & North Gate (Outdoor)',
    true,
    28.5450,
    77.1926,
    (date_trunc('day', now() at time zone 'Asia/Kolkata') + interval '2 days 7 hours') at time zone 'Asia/Kolkata',
    (date_trunc('day', now() at time zone 'Asia/Kolkata') + interval '2 days 9 hours') at time zone 'Asia/Kolkata',
    45,
    true
  ),
  (
    'demo-esports-team-challenge',
    '[Demo] Esports Team Challenge',
    '[डेमो] ईस्पोर्ट्स टीम चैलेंज',
    'Five-a-side campus LAN tournament with live bracket matches and commentary. Bring your student ID for check-in.',
    'लाइव ब्रैकेट मैचों और कमेंट्री के साथ फाइव-ए-साइड कैंपस लैन टूर्नामेंट। चेक-इन के लिए अपना छात्र आईडी कार्ड साथ लाएँ।',
    'Sports',
    'Campus Gaming & Esports Guild',
    'Student Activity Center, Arena Hall',
    false,
    null,
    null,
    (date_trunc('day', now() at time zone 'Asia/Kolkata') + interval '4 days 16 hours') at time zone 'Asia/Kolkata',
    (date_trunc('day', now() at time zone 'Asia/Kolkata') + interval '4 days 19 hours') at time zone 'Asia/Kolkata',
    100,
    true
  ),
  (
    'demo-student-startup-pitch',
    '[Demo] Student Startup Pitch',
    '[डेमो] स्टूडेंट स्टार्टअप पिच',
    'Early-stage student founders pitch 5-minute product demos to campus mentors and alumni builders.',
    'शुरुआती चरण के छात्र संस्थापक कैंपस मेंटर्स और एलुमनाई बिल्डर्स के सामने 5 मिनट का प्रोडक्ट डेमो प्रस्तुत करेंगे।',
    'Tech',
    'Entrepreneurship & Innovation Cell',
    'Innovation Lab, Block B - Auditorium',
    false,
    null,
    null,
    (date_trunc('day', now() at time zone 'Asia/Kolkata') + interval '5 days 14 hours') at time zone 'Asia/Kolkata',
    (date_trunc('day', now() at time zone 'Asia/Kolkata') + interval '5 days 16 hours 30 minutes') at time zone 'Asia/Kolkata',
    90,
    true
  )
on conflict (slug) do nothing;
