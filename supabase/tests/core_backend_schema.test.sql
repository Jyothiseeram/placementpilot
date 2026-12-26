-- Phase 5 Core Backend Schema & RLS Security Tests (pgTAP)
-- Local test file only — NOT YET EXECUTED against any database.
-- Run with `supabase test db` only after owner authorizes applying migrations locally.

BEGIN;

SELECT plan(24);

-- Test identities (auth.users insert triggers handle_new_user)
INSERT INTO auth.users (
  id,
  instance_id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  raw_user_meta_data,
  created_at,
  updated_at
)
VALUES
  (
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'phase5.student1@example.edu',
    'not-a-real-hash',
    now(),
    '{"full_name": "Phase5 Student One"}'::jsonb,
    now(),
    now()
  ),
  (
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'phase5.student2@example.edu',
    'not-a-real-hash',
    now(),
    '{"full_name": "Phase5 Student Two"}'::jsonb,
    now(),
    now()
  ),
  (
    'cccccccc-cccc-cccc-cccc-cccccccccccc',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'phase5.admin@example.edu',
    'not-a-real-hash',
    now(),
    '{"full_name": "Phase5 Admin"}'::jsonb,
    now(),
    now()
  );

-- Owner-level bootstrap of admin row (postgres, auth.uid() IS NULL)
UPDATE public.profiles
SET role = 'admin'
WHERE id = 'cccccccc-cccc-cccc-cccc-cccccccccccc';

-- Seed published and draft curriculum/question data as admin
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', 'cccccccc-cccc-cccc-cccc-cccccccccccc', true);
SELECT set_config('request.jwt.claim.role', 'authenticated', true);

INSERT INTO public.roadmaps (id, slug, title, domain, difficulty, is_published, created_by)
VALUES
  ('10000000-0000-0000-0000-000000000001', 'dsa-mastery', 'DSA Mastery', 'coding', 'medium', true, 'cccccccc-cccc-cccc-cccc-cccccccccccc'),
  ('10000000-0000-0000-0000-000000000002', 'draft-track', 'Draft Track', 'technical', 'hard', false, 'cccccccc-cccc-cccc-cccc-cccccccccccc');

INSERT INTO public.roadmap_items (id, roadmap_id, title, domain, difficulty, sort_order)
VALUES
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'Arrays & Hashing', 'coding', 'easy', 1),
  ('20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000002', 'Draft Item', 'technical', 'hard', 1);

INSERT INTO public.questions (id, slug, title, prompt, domain, difficulty, is_published, created_by)
VALUES
  ('30000000-0000-0000-0000-000000000001', 'phase5-two-sum', 'Phase5 Two Sum', 'Find two indices summing to target.', 'coding', 'easy', true, 'cccccccc-cccc-cccc-cccc-cccccccccccc'),
  ('30000000-0000-0000-0000-000000000002', 'draft-q', 'Draft Question', 'Unpublished prompt.', 'coding', 'hard', false, 'cccccccc-cccc-cccc-cccc-cccccccccccc');

RESET ROLE;

-- Case 1: item_count trigger accuracy
SELECT is(
  (SELECT item_count FROM public.roadmaps WHERE id = '10000000-0000-0000-0000-000000000001'),
  1,
  'Trigger maintains roadmaps.item_count after roadmap_items insert'
);

-- Case 2: Anonymous access boundaries
SET LOCAL ROLE anon;
SELECT set_config('request.jwt.claim.sub', '', true);
SELECT set_config('request.jwt.claim.role', 'anon', true);

SELECT is(
  (SELECT count(*)::INTEGER FROM public.roadmaps WHERE id IN ('10000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000002')),
  1,
  'Anon can read only published roadmaps'
);

SELECT is(
  (SELECT count(*)::INTEGER FROM public.roadmap_items WHERE id IN ('20000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000002')),
  1,
  'Anon can read only items of published roadmaps'
);

SELECT throws_like(
  $$SELECT count(*) FROM public.questions$$,
  'permission denied%',
  'Anon cannot query questions'
);

SELECT throws_like(
  $$SELECT count(*) FROM public.student_preferences$$,
  'permission denied%',
  'Anon cannot query student_preferences'
);

SELECT throws_like(
  $$SELECT count(*) FROM public.practice_attempts$$,
  'permission denied%',
  'Anon cannot query practice_attempts'
);

SELECT throws_like(
  $$SELECT count(*) FROM public.bookmarks$$,
  'permission denied%',
  'Anon cannot query bookmarks'
);

RESET ROLE;

-- Case 3: Student 1 authorized operations and isolation
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', true);
SELECT set_config('request.jwt.claim.role', 'authenticated', true);

INSERT INTO public.student_preferences (user_id, target_role, preferred_domains, daily_study_minutes, onboarding_completed)
VALUES ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'SDE', ARRAY['coding', 'technical'], 90, true);

SELECT is(
  (SELECT target_role FROM public.student_preferences WHERE user_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  'SDE',
  'Student 1 can create and read own preferences'
);

SELECT is(
  (SELECT count(*)::INTEGER FROM public.questions WHERE id IN ('30000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000002')),
  1,
  'Active student can read only published questions'
);

SELECT throws_like(
  $$INSERT INTO public.roadmaps (slug, title, domain) VALUES ('hacked', 'Hacked', 'coding')$$,
  '%row-level security%',
  'Student cannot insert into roadmaps'
);

INSERT INTO public.student_roadmap_progress (user_id, roadmap_id, roadmap_item_id, status)
VALUES ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '10000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', 'completed');

SELECT ok(
  (SELECT completed_at IS NOT NULL FROM public.student_roadmap_progress WHERE user_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  'completed_at is populated automatically when progress status is completed'
);

SELECT throws_like(
  $$INSERT INTO public.student_roadmap_progress (user_id, roadmap_id, roadmap_item_id, status) VALUES ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '10000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000002', 'in_progress')$$,
  '%row-level security%',
  'Student cannot record progress against unpublished roadmaps'
);

SELECT throws_like(
  $$INSERT INTO public.student_roadmap_progress (user_id, roadmap_id, roadmap_item_id, status) VALUES ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '10000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000002', 'in_progress')$$,
  '%fk_progress_item_matches_roadmap%',
  'Composite FK rejects mismatched roadmap_id and roadmap_item_id'
);

INSERT INTO public.practice_attempts (user_id, question_id, status, score, time_spent_seconds)
VALUES ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '30000000-0000-0000-0000-000000000001', 'solved', 100, 180);

SELECT throws_like(
  $$INSERT INTO public.practice_attempts (user_id, question_id, status) VALUES ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '30000000-0000-0000-0000-000000000002', 'attempted')$$,
  '%row-level security%',
  'Student cannot submit attempts for unpublished questions'
);

INSERT INTO public.bookmarks (user_id, target_type, question_id, private_note)
VALUES ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'question', '30000000-0000-0000-0000-000000000001', 'Review hash map');

SELECT throws_like(
  $$INSERT INTO public.bookmarks (user_id, target_type, question_id, roadmap_item_id) VALUES ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'question', '30000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001')$$,
  '%chk_bookmarks_exactly_one_target%',
  'Bookmark check constraint rejects dual targets'
);

SELECT throws_like(
  $$UPDATE public.bookmarks SET user_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb' WHERE user_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'$$,
  'permission denied%',
  'Column grant prevents student from mutating bookmark user_id'
);

RESET ROLE;

-- Case 4: Student 2 cannot access Student 1 data
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', true);
SELECT set_config('request.jwt.claim.role', 'authenticated', true);

SELECT is(
  (SELECT count(*)::INTEGER FROM public.student_preferences WHERE user_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  0,
  'Student 2 cannot read Student 1 preferences'
);

SELECT is(
  (SELECT count(*)::INTEGER FROM public.student_roadmap_progress WHERE user_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  0,
  'Student 2 cannot read Student 1 roadmap progress'
);

SELECT is(
  (SELECT count(*)::INTEGER FROM public.practice_attempts WHERE user_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  0,
  'Student 2 cannot read Student 1 practice attempts'
);

SELECT is(
  (SELECT count(*)::INTEGER FROM public.bookmarks WHERE user_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  0,
  'Student 2 cannot read Student 1 bookmarks'
);

RESET ROLE;

-- Case 5: Admin can inspect drafts and student records
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', 'cccccccc-cccc-cccc-cccc-cccccccccccc', true);
SELECT set_config('request.jwt.claim.role', 'authenticated', true);

SELECT is(
  (SELECT count(*)::INTEGER FROM public.roadmaps WHERE id IN ('10000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000002')),
  2,
  'Admin can view both published and draft roadmaps'
);

SELECT is(
  (SELECT count(*)::INTEGER FROM public.questions WHERE id IN ('30000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000002')),
  2,
  'Admin can view both published and draft questions'
);

DELETE FROM public.roadmap_items WHERE id = '20000000-0000-0000-0000-000000000001';
SELECT is(
  (SELECT item_count FROM public.roadmaps WHERE id = '10000000-0000-0000-0000-000000000001'),
  0,
  'Trigger decrements roadmaps.item_count on roadmap_items delete'
);

SELECT public.admin_set_user_active('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', false);
RESET ROLE;

-- Case 6: Deactivated student cannot read published questions
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', true);
SELECT set_config('request.jwt.claim.role', 'authenticated', true);

SELECT is(
  (SELECT count(*)::INTEGER FROM public.questions),
  0,
  'Deactivated student cannot read published questions'
);

RESET ROLE;

SELECT * FROM finish();
ROLLBACK;
