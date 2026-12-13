-- ============================================================================
-- Static-site CMS on Supabase: schema, security and seed
-- Model:  site_draft      (owner edits; private)
--         site_published  (what the static build reads; public, read-only)
--         site_revisions  (automatic history of the draft; private)
--         site_admins     (allowlist of owner emails)
-- Writes happen only through SECURITY DEFINER functions that check
-- is_site_admin(). Nothing is writable by anon, and nothing private is readable.
-- ============================================================================

-- ---------- allowlist ----------
create table if not exists public.site_admins (
  email     text primary key check (email = lower(email) and position('@' in email) > 1),
  added_at  timestamptz not null default now()
);

-- true when the signed-in user (verified email from Supabase Auth) is on the allowlist
create or replace function public.is_site_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) = false
     and exists (
       select 1 from public.site_admins a
       where a.email = lower(coalesce(auth.jwt() ->> 'email', ''))
     );
$$;

-- ---------- content shape check (keeps a bad save from breaking the site) ----------
create or replace function public.site_content_valid(c jsonb)
returns boolean
language plpgsql
immutable
set search_path = ''
as $$
declare k jsonb; d jsonb;
begin
  -- note: "is distinct from" so a MISSING key (NULL) fails the check instead of slipping through
  if jsonb_typeof(c) is distinct from 'object' or (c ->> 'version') is distinct from '1' then return false; end if;
  if jsonb_typeof(c -> 'owner') is distinct from 'object' or jsonb_typeof(c -> 'owner' -> 'name') is distinct from 'string' then return false; end if;
  if jsonb_typeof(c -> 'courses') is distinct from 'array' then return false; end if;
  for k in select * from jsonb_array_elements(c -> 'courses') loop
    if jsonb_typeof(k -> 'id') is distinct from 'string'
       or jsonb_typeof(k -> 'reflections') is distinct from 'array'
       or jsonb_typeof(k -> 'documents') is distinct from 'array' then return false; end if;
    for d in select * from jsonb_array_elements(k -> 'documents') loop
      if coalesce(d ->> 'url', '') <> '' and (d ->> 'url') !~* '^https://' then return false; end if;
    end loop;
  end loop;
  return true;
end $$;

-- ---------- content tables ----------
create table if not exists public.site_draft (
  id          text primary key default 'main' check (id = 'main'),
  content     jsonb not null check (public.site_content_valid(content) and pg_column_size(content) < 1000000),
  updated_at  timestamptz not null default now(),
  updated_by  uuid
);
create table if not exists public.site_published (
  id            text primary key default 'main' check (id = 'main'),
  content       jsonb not null check (public.site_content_valid(content)),
  published_at  timestamptz not null default now(),
  published_by  uuid
);
create table if not exists public.site_revisions (
  id        bigint generated always as identity primary key,
  content   jsonb not null,
  note      text check (char_length(note) <= 200),
  saved_at  timestamptz not null default now(),
  saved_by  uuid
);
create index if not exists site_revisions_saved_at_idx on public.site_revisions (saved_at desc);

-- ---------- row level security ----------
alter table public.site_admins    enable row level security;
alter table public.site_draft     enable row level security;
alter table public.site_published enable row level security;
alter table public.site_revisions enable row level security;

-- public: read the published site only
drop policy if exists "published readable by everyone" on public.site_published;
create policy "published readable by everyone" on public.site_published
  for select to anon, authenticated using (true);

-- admins: read draft + history; a signed-in user may see only their own allowlist row
drop policy if exists "draft readable by admins" on public.site_draft;
create policy "draft readable by admins" on public.site_draft
  for select to authenticated using (public.is_site_admin());
drop policy if exists "revisions readable by admins" on public.site_revisions;
create policy "revisions readable by admins" on public.site_revisions
  for select to authenticated using (public.is_site_admin());
drop policy if exists "own allowlist row" on public.site_admins;
create policy "own allowlist row" on public.site_admins
  for select to authenticated using (email = lower(coalesce(auth.jwt() ->> 'email', '')));

-- no insert/update/delete policies anywhere: direct writes are impossible through the API
revoke all on public.site_admins, public.site_draft, public.site_revisions from anon;
revoke insert, update, delete on public.site_admins, public.site_draft, public.site_published, public.site_revisions from anon, authenticated;
grant select on public.site_published to anon, authenticated;
grant select on public.site_draft, public.site_revisions, public.site_admins to authenticated;

-- ---------- write functions (all check is_site_admin) ----------
create or replace function public.save_draft(p_content jsonb, p_base timestamptz, p_note text default null)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare cur public.site_draft%rowtype; v_now timestamptz := clock_timestamp();
begin
  if not public.is_site_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  if not public.site_content_valid(p_content) then raise exception 'invalid_content' using errcode = '22023'; end if;
  select * into cur from public.site_draft where id = 'main' for update;
  if found then
    if p_base is not null and cur.updated_at <> p_base then raise exception 'stale_write' using errcode = 'P0001'; end if;
    insert into public.site_revisions (content, note, saved_by) values (cur.content, left(p_note, 200), auth.uid());
    update public.site_draft set content = p_content, updated_at = v_now, updated_by = auth.uid() where id = 'main';
  else
    insert into public.site_draft (content, updated_at, updated_by) values (p_content, v_now, auth.uid());
  end if;
  delete from public.site_revisions where id in (select id from public.site_revisions order by saved_at desc offset 200);
  return v_now;
end $$;

create or replace function public.restore_revision(p_id bigint)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare v jsonb;
begin
  if not public.is_site_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  select content into v from public.site_revisions where id = p_id;
  if v is null then raise exception 'not_found' using errcode = 'P0002'; end if;
  return public.save_draft(v, null, 'Restored version ' || p_id);
end $$;

create or replace function public.publish_site()
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare v_now timestamptz := clock_timestamp();
begin
  if not public.is_site_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  insert into public.site_published (id, content, published_at, published_by)
    select 'main', content, v_now, auth.uid() from public.site_draft where id = 'main'
  on conflict (id) do update set content = excluded.content, published_at = excluded.published_at, published_by = excluded.published_by;
  return v_now;
end $$;

revoke all on function public.is_site_admin(), public.save_draft(jsonb, timestamptz, text), public.restore_revision(bigint), public.publish_site() from public, anon;
grant execute on function public.is_site_admin(), public.save_draft(jsonb, timestamptz, text), public.restore_revision(bigint), public.publish_site() to authenticated;

-- ---------- storage: public files, admin-only writes ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('site-files', 'site-files', true, 26214400, array[
  'image/jpeg','image/png','image/webp','image/gif','application/pdf',
  'audio/mpeg','audio/mp4','audio/wav','video/mp4',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "site-files admin insert" on storage.objects;
create policy "site-files admin insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'site-files' and public.is_site_admin());
drop policy if exists "site-files admin update" on storage.objects;
create policy "site-files admin update" on storage.objects for update to authenticated
  using (bucket_id = 'site-files' and public.is_site_admin());
drop policy if exists "site-files admin delete" on storage.objects;
create policy "site-files admin delete" on storage.objects for delete to authenticated
  using (bucket_id = 'site-files' and public.is_site_admin());
drop policy if exists "site-files admin list" on storage.objects;
create policy "site-files admin list" on storage.objects for select to authenticated
  using (bucket_id = 'site-files' and public.is_site_admin());
-- Public bucket: files are served by URL to everyone; listing the bucket stays admin-only.

-- ---------- seed ----------
insert into public.site_draft (id, content) values ('main', $seed${
 "version": 1,
 "owner": {
  "name": "Lamis Quisar",
  "headline": "BBA student, planning to major in MIS",
  "about": "Hey! I’m Lamis, a BBA student, planning to major in MIS. When I’m not working with spreadsheets or listening to lectures, I might be practicing Arabic calligraphy, doing henna, baking, or driving around Doha. I love sunsets too. Here’s to tracking every semester as I grow!",
  "interests": [
   "Arabic calligraphy",
   "Henna",
   "Baking",
   "Driving around Doha",
   "Sunsets"
  ],
  "email": "lq2504148@qu.edu.qa",
  "linkedin": "https://www.linkedin.com/in/lamis-quisar-b82989328/",
  "cvUrl": "https://docs.google.com/document/d/1SnoKQqUZQyRzrMa6ZQcpy4CQgVN8qzwS/edit?usp=sharing",
  "photoUrl": ""
 },
 "courses": [
  {
   "id": "fall-2026-hons-102",
   "term": "Fall 2026",
   "code": "HONS 102",
   "title": "Introduction to Honors",
   "section": "L54",
   "instructor": "Dr. Iglal",
   "headline": "A semester of slowing down and connecting",
   "summary": "Real growth happens when curiosity meets connection and hands-on experiences — around a classroom circle, a debate table, a guest talk, a workshop or a creative stall.",
   "overall": [
    "Looking back at this semester, what stands out most is how much this course invited us to slow down, reflect and truly connect beyond lectures. At the beginning of the semester, I set out expecting to learn skills I could apply to my daily life, bringing empathy as my core strength while aiming to overcome my challenge with public speaking by engaging more often in class. I also committed to supporting my peers whenever they needed me and holding myself accountable by completing things on time rather than leaving them until the end to avoid unwanted stress. The circle time in the class showed us how to sit, share names, a favorite thing and something strange or disliked while everyone clapped and welcomed each other. This moment set a tone where people felt seen and heard, not just graded. Early in the course, we made \"Me\" mind maps which we developed throughout the semester. It helped us bring ourselves into the room from day one without hiding ourselves.",
    "Personally, this course helped me notice how I show up when learning is not memorization or formulas, and it gave me real opportunities to act on my early commitments. Working through case analyses, thinking passages, small group discussions and debates taught me to listen to perspectives, lean on empathy and question my own assumptions. Writing manifestos during the self-awareness sessions helped me put words to what matters to me. As someone who naturally prefers quieter spaces and small circles to crowds, stepping into debates, working on an interview and sharing creative work at the Creative Honors Marketplace directly challenged my fear of public speaking and stretched my confidence in a very real way.",
    "Academically, Introduction to Honors gave me experiences that complement my business studies in ways a standard textbook never could. Guest sessions and workshops—such as Dr. Yousri Marzouki’s talk on identity, Dr. Abdelhakim’s sessions on library resources, EndNote and the importance of research, and Ms. Muneera’s perfectionism workshop—broadened my view of technology, research and empathy. Taking part in the Creative Honors Marketplace alongside my peers and supporting one another strengthened my planning and communication.",
    "My biggest takeaway from this course is that real growth happens when curiosity meets connection and hands-on experiences—whether around a classroom circle, a debate table, a guest talk, a workshop or a creative stall. With busy weeks, missed classes and the ups and downs of a full semester, having Dr. Iglal as such a supportive professor who checked in on me and encouraged me when times got tough genuinely helped me keep going. I am leaving the course having followed through on the skills, empathy, accountability and confidence I hoped to build at the start, carrying forward a sense of self-awareness through the rest of the Honors Program."
   ],
   "driveFolder": "https://drive.google.com/drive/folders/1Q_aQftBwmY46lHZ2QPemDkpt8tQgZ3Tv?usp=sharing",
   "reflections": [
    {
     "id": "first-class",
     "kind": "class",
     "title": "First Class",
     "date": "2026-08-23",
     "body": [
      "My very first honors class on August 23rd set a tone unlike any other university class I’ve experienced. Usually, the first day of classes at university feels like a checklist—going over syllabus rules, quiz guidelines, exam dates, and expectations before anyone even learns each other’s names. Instead, we were asked to sit together in a big circle on the floor and were welcomed with warm, happy smiles. Everyone got a chance to speak and introduce themselves with their name, something they love doing, something weird about themselves or something they don't like, and whatever else they felt comfortable sharing. Our professor made sure everyone actually got their turn and felt heard, and as soon as someone finished talking, the whole room clapped for them. It made such an unforgettable first impression that I went straight home and told my parents all about my day."
     ],
     "docIds": []
    },
    {
     "id": "mind-map-mock-debate",
     "kind": "class",
     "title": "Mind Map, Mock Debate & Critical Thinking",
     "date": "2026-08-31",
     "body": [
      "On August 31, making a \"Me\" mind map of everything we are, like, and dislike—including things like henna, loving watching football, long car drives, beaches and sunsets, being a procrastinator or overthinker, being the eldest sibling, and caring deeply—made me pause and put parts of myself on paper that I’d never really mapped out before. I thought I already knew myself pretty well, yet seeing all those little pieces side by side made me reflect more on who I am. That same day, we were randomly asked whether we liked purple or not and split into purple and blue teams for a mock debate on which color was better, working together to come up with points ahead of our graded debate.",
      "In the following class on critical thinking and why it matters, our professor—the sweetest ever—even brought treats to celebrate, making teamwork and questioning assumptions feel lively and genuinely fun."
     ],
     "docIds": []
    },
    {
     "id": "womens-rights-discussion",
     "kind": "class",
     "title": "Women’s Rights Group Discussion",
     "date": "2026-09-09",
     "body": [
      "Discussing women’s rights in small groups on September 9 gave us a space to look past surface opinions and think more deeply about how expectations play out in different parts of life. Different groups took on areas like workplaces, education, homes, and marriages before presenting, and our group focused on homes. Looking up credible sources and scientific facts while talking through the reality of high expectations and unfair treatment really got us thinking—and even got us a little fired up—as we voiced our thoughts openly, with our professor spoiling us with donuts too!"
     ],
     "docIds": []
    },
    {
     "id": "self-awareness-manifesto",
     "kind": "class",
     "title": "Self-Awareness & Personal Manifesto",
     "date": "2026-10-21",
     "body": [
      "The October 21 session on self-awareness—which included a short video of a TED talk and guiding questions to help us dig into our own purpose—gave me a quiet, honest pause in the middle of a busy semester. Writing my personal manifesto helped me put into words how much I care about living quietly, honestly, and with purpose, centering my life around my religion without compromising my values, and staying away from gossip, lying, or mind games. Working through those reflection questions also made me think about what success really means to me beyond titles, fame, or chasing lots of money: waking up to meaningful work, eventually balancing career growth with caring for family and home, staying debt-free and charitable, and growing stronger as an introvert who loves a small circle, beach trips, and planning ahead without losing kindness."
     ],
     "docIds": [
      "personal-manifesto"
     ]
    },
    {
     "id": "global-citizenship",
     "kind": "class",
     "title": "Global Citizenship",
     "date": "2026-11-18",
     "body": [
      "Starting this topic on November 18 shifted how I look at everyday products and my place in the world. Watching the mini-documentary about factory workers behind major clothing brands—and seeing how imported cheap labor and the growing gap between rich and poor tie directly into what we buy—made the human cost behind globalization feel very real. Our class discussion challenged the habit of thinking only about ourselves or our own country, pushing us instead to view ourselves as people of the globe so we build deeper empathy and start making small changes today that lead to a better world years from now. Doing the imaginary cafe activity with tissues—writing down global problems like concentrated power, water shortages, and the misuse of AI, and then watching our professor tear the tissues apart—was a simple, visual reminder of how fragile our shared world really is."
     ],
     "docIds": [
      "global-citizenship-essay"
     ]
    },
    {
     "id": "interview-reflection",
     "kind": "experiential",
     "title": "Interview Reflection",
     "date": "",
     "body": [
      "During my interview, I reached out on LinkedIn to Mr. Ghanim Al‑Sulaiti, founder and CEO of Enbat Holdings, who owns Evergreen Organics and Mylk. I wanted to learn how he introduced a business concept in Qatar. Initiating contact as a student felt intimidating at first. However, he replied warmly and connected me with his assistant to arrange a Google Meet interview. This experience showed me how much clear purpose and genuine curiosity can open doors.",
      "Speaking with Mr. Ghanim changed how I view entrepreneurship and career paths. He spent nine years as a Doha Metro tunnel engineer and now works in smart city management at Lusail City. Ghanim's story proved that I do not have to abandon a background to build something creative. What stood out most was his focus on impact over awards or numbers. Ghanim framed plant‑based food around heritage and food security, saying \"bringing vegetables back to the main dish.\" He balances health, environmental care and sustainable profit. Preparing the questions, conducting the interview and turning the conversation into a magazine‑style report strengthened my outreach, active listening and writing. This process gave me confidence to back my own ideas."
     ],
     "docIds": [
      "entrepreneurial-interview",
      "audio-recording"
     ]
    },
    {
     "id": "debate-in-the-library",
     "kind": "experiential",
     "title": "Debate in the Library",
     "date": "",
     "body": [
      "Moving into the special U-shaped library room for our debate on misandry (\"Has Misandry Gone Too Far, or Is It a Justified Response to Gender Inequality?\") immediately made the whole thing feel more formal and real. Because public speaking makes me nervous, I was definitely tense going in, especially when thinking about speaking up and responding to points. Our professor did a lot to ease that pressure—motivating all of us, reminding us we didn't need to be nervous, and giving people space when they struggled since she understood how tough public speaking can be. When it was my turn, I argued that misandry hurts both sides and doesn't help our community grow, and doing it in such a supportive, non-judgmental room made a nerve-wracking exercise turn into something genuinely rewarding."
     ],
     "docIds": []
    },
    {
     "id": "creative-honors-marketplace",
     "kind": "experiential",
     "title": "Creative Honors Marketplace",
     "date": "2026-11-09",
     "body": [
      "The Creative Honors Marketplace on November 9 was one of the most memorable and hands-on parts of the semester. Having two full classes to prepare—with our professor generously sharing all the art materials she had—let us turn ideas into something tangible instead of just talking about them. In my art group, I made tiny Arabic calligraphy pieces while teammates worked on decorated posters, printed money, slime and other paintings, right alongside lots of other creative stalls across the room. Setting up our stall, pricing items, making choices, managing a budget, and negotiating with visitors taught us practical lessons in communication and decision-making in a really fun setting. Walking around to see everyone’s stalls—and especially enjoying the baking stall—made the whole day feel energetic and memorable."
     ],
     "docIds": [
      "pictures"
     ]
    },
    {
     "id": "guest-speaker-dr-yousri-marzouki",
     "kind": "speaker",
     "title": "Guest Speaker: Dr. Yousri Marzouki",
     "date": "2026-09-16",
     "body": [
      "Having Dr. Yousri Marzouki, Director of the Honors Program, speak about digital identity in the College of Education on September 16 was super engaging because it felt like a real conversation rather than a stiff lecture. Talking about video games, how people can seem completely different online than they are in real life, hiding behind screens, and the psychology behind those shifts made us pay closer attention to how digital spaces shape behavior. We got plenty of chances to interact, share real-time stories, and react to what was being discussed, which kept everyone involved and tied psychology and technology straight back to self-awareness in Honors."
     ],
     "docIds": []
    },
    {
     "id": "guest-speaker-dr-abdelhakim",
     "kind": "speaker",
     "title": "Guest Speaker: Dr. Abdelhakim",
     "date": "2026-09-21",
     "body": [
      "The guest sessions with Dr. Abdelhakim, Senior Information Literacy Librarian, on September 21 and October 12 were practical checkpoints for how I do academic research and build my professional presence at QU. He introduced us to extensive library resources, demonstrated how EndNote helps organize and format references without the headache of doing everything manually, and talked through why LinkedIn and forming genuine connections matter early in university. Just as valuable was his warmth and encouragement to stay connected and ask him for help whenever we need it—a reassuring reminder that strong research tools and people willing to guide you are right there when you reach out."
     ],
     "docIds": []
    },
    {
     "id": "practitioner-led-workshop",
     "kind": "workshop",
     "title": "Practitioner-Led Workshop",
     "date": "2026-11-25",
     "body": [
      "During Ms. Muneera’s practitioner-led workshop on perfectionism on November 25, we didn’t just talk about the idea in theory—we put it straight into practice with the 80% challenge and choosing to be \"perfectly imperfect.\" Hearing from someone with her background—a Qatar University Honors alumna, psychologist at Daam Behavioral Health Care Centre, and Cognitive Neuroscience graduate from Maastricht University—made the discussion feel grounded in real life, both during university and after graduation. What made the session stand out most was how welcoming and interactive the room felt: she made sure every single person who wanted to speak got a turn, truly listened to us, and connected our thoughts together so the whole session stayed engaging.",
      "For my 80% challenge, I decided to test this mindset on a study chapter by going through the topic once instead of redoing every sum twice, and leaving histograms and graphs as they were even though they looked really messy. Holding back from redoing them wasn’t easy at first—my brain kept pushing me to redo things and bringing up worries that I wouldn’t remember the material later or do well on the upcoming exam.",
      "In reality, none of the worst-case fears I predicted happened. I still remembered the concepts, it didn’t take nearly as much time as I expected, and I avoided the exhaustion that comes from redoing work over and over just hoping it will stick better. Using the saved time and energy to step away, spend time with family, do some online shopping, and still feel energetic enough to move on to another chapter instead of getting stuck on one showed me how practical that shift can be—and I’ve included the finished assignment in the Documents section of this e-portfolio."
     ],
     "docIds": [
      "practitioner-assignment"
     ]
    }
   ],
   "documents": [
    {
     "id": "cv",
     "section": "documents",
     "type": "doc",
     "title": "CV",
     "blurb": "My current CV.",
     "url": "https://docs.google.com/document/d/1SnoKQqUZQyRzrMa6ZQcpy4CQgVN8qzwS/edit?usp=sharing"
    },
    {
     "id": "personal-manifesto",
     "section": "documents",
     "type": "doc",
     "title": "Personal Manifesto",
     "blurb": "The manifesto I wrote during the self-awareness sessions.",
     "url": "https://docs.google.com/document/d/1CH9M1CBcH40cSt9DRZ0AcwyquXsx3JV4/edit?usp=drive_link"
    },
    {
     "id": "entrepreneurial-interview",
     "section": "documents",
     "type": "file",
     "title": "Entrepreneurial Interview",
     "blurb": "Full report of my entrepreneurial interview with Mr. Ghanim Al Sulaiti, Founder of Enbat Holdings.",
     "url": "https://drive.google.com/file/d/1WjzzSdk3diGuo-KERhxorXDAfaeYAlJl/view?usp=drive_link"
    },
    {
     "id": "practitioner-assignment",
     "section": "documents",
     "type": "doc",
     "title": "Practitioner Assignment",
     "blurb": "My assignment for the practitioner session with Ms. Muneera.",
     "url": "https://docs.google.com/document/d/1xstxqvHlq5sU3ClS4cv3FyUDJN1C6zKS/edit?usp=drive_link"
    },
    {
     "id": "global-citizenship-essay",
     "section": "documents",
     "type": "doc",
     "title": "Global Citizenship",
     "blurb": "My essay on global citizenship.",
     "url": "https://docs.google.com/document/d/1ExLad8A6_32wF1LPwtdvjsHRSJAddeHZ/edit?usp=drive_link"
    },
    {
     "id": "pictures",
     "section": "media",
     "type": "folder",
     "title": "Pictures",
     "blurb": "Pictures captured throughout the semester.",
     "url": "https://drive.google.com/drive/folders/1qpkoLWdGzjzpXTVQ7hMrxRYA-8ltFuVt"
    },
    {
     "id": "audio-recording",
     "section": "media",
     "type": "audio",
     "title": "Interview Audio Recording",
     "blurb": "Audio recording of my entrepreneurial interview.",
     "url": "https://drive.google.com/file/d/1oxw41pie8kE-L_FQqUuHRTsPHlfu_NS0/view?usp=sharing"
    }
   ]
  }
 ]
}$seed$::jsonb) on conflict (id) do nothing;
insert into public.site_published (id, content) select 'main', content from public.site_draft where id = 'main' on conflict (id) do nothing;
-- Make the draft count as published at seed time
update public.site_published set published_at = (select updated_at from public.site_draft where id = 'main') where id = 'main';

-- ---------- add the owner (edit the email, then run) ----------
-- insert into public.site_admins (email) values ('owner@example.com');
