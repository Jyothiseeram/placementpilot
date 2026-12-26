-- 100 DSA Problems Collection Seed, Uniqueness & RLS Tests
BEGIN;

SELECT plan(15);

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
    'e1111111-1111-1111-1111-111111111111',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'dsa.student1@example.edu',
    'not-a-real-hash',
    now(),
    '{"full_name": "DSA Student One"}'::jsonb,
    now(),
    now()
  ),
  (
    'e2222222-2222-2222-2222-222222222222',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'dsa.student2@example.edu',
    'not-a-real-hash',
    now(),
    '{"full_name": "DSA Student Two"}'::jsonb,
    now(),
    now()
  ),
  (
    'e3333333-3333-3333-3333-333333333333',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'dsa.inactive@example.edu',
    'not-a-real-hash',
    now(),
    '{"full_name": "DSA Inactive Student"}'::jsonb,
    now(),
    now()
  );

UPDATE public.profiles
SET is_active = false
WHERE id = 'e3333333-3333-3333-3333-333333333333';

-- 1-5: Verify exact 100 seeded problems, serials 1..100, 57 easy, 43 medium, 100 valid URLs
SELECT is(
  (SELECT count(*)::INTEGER FROM public.questions WHERE collection_slug = '100-dsa-placement-prep' AND is_published = true),
  100,
  '100 DSA collection contains exactly 100 published questions'
);

SELECT is(
  (SELECT count(DISTINCT serial_number)::INTEGER FROM public.questions WHERE collection_slug = '100-dsa-placement-prep' AND serial_number BETWEEN 1 AND 100),
  100,
  '100 DSA collection has unique serial numbers from 1 to 100'
);

SELECT is(
  (SELECT count(*)::INTEGER FROM public.questions WHERE collection_slug = '100-dsa-placement-prep' AND difficulty = 'easy'),
  57,
  '100 DSA collection preserves exact count of 57 Easy problems'
);

SELECT is(
  (SELECT count(*)::INTEGER FROM public.questions WHERE collection_slug = '100-dsa-placement-prep' AND difficulty = 'medium'),
  43,
  '100 DSA collection preserves exact count of 43 Medium problems'
);

SELECT is(
  (SELECT count(*)::INTEGER FROM public.questions WHERE collection_slug = '100-dsa-placement-prep' AND external_url ~ '^https?://'),
  100,
  'All 100 DSA problems preserve valid external URLs'
);

-- 6. Duplicate (collection_slug, serial_number) rejected by uq_questions_collection_serial
SELECT throws_like(
  $$INSERT INTO public.questions (slug, title, prompt, domain, difficulty, collection_slug, serial_number, external_url, is_published)
    VALUES ('dsa-dup-serial', 'Dup Serial', 'Prompt', 'coding', 'easy', '100-dsa-placement-prep', 1, 'https://leetcode.com/problems/two-sum/', true)$$,
  '%uq_questions_collection_serial%',
  'Unique partial index blocks duplicate serial numbers in the same collection'
);

-- 7. Anon cannot read dsa_problem_progress
SET LOCAL ROLE anon;
SELECT throws_like(
  $$SELECT count(*) FROM public.dsa_problem_progress$$,
  'permission denied%',
  'Anon cannot query dsa_problem_progress'
);

-- 8-12. Student 1 can read collection metadata, cannot select answer_explanation, and can manage tracker progress
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', 'e1111111-1111-1111-1111-111111111111', true);
SELECT set_config('request.jwt.claim.role', 'authenticated', true);

SELECT throws_like(
  $$SELECT answer_explanation FROM public.questions WHERE collection_slug = '100-dsa-placement-prep' LIMIT 1$$,
  'permission denied%',
  'Authenticated students still cannot select questions.answer_explanation'
);

INSERT INTO public.dsa_problem_progress (user_id, question_id, tracker_status, opened_at, personal_notes)
VALUES (
  'e1111111-1111-1111-1111-111111111111',
  'd1000000-0000-4000-8000-000000000001',
  'not_started',
  now(),
  'Opened LeetCode link to read constraints'
);

SELECT is(
  (SELECT tracker_status || ':' || COALESCE(solved_at::TEXT, 'null') FROM public.dsa_problem_progress WHERE user_id = 'e1111111-1111-1111-1111-111111111111' AND question_id = 'd1000000-0000-4000-8000-000000000001'),
  'not_started:null',
  'Opening an external problem does not auto-mark it solved'
);

UPDATE public.dsa_problem_progress
SET tracker_status = 'solved', personal_notes = 'Used hash map in O(n)'
WHERE user_id = 'e1111111-1111-1111-1111-111111111111'
  AND question_id = 'd1000000-0000-4000-8000-000000000001';

SELECT ok(
  (SELECT solved_at IS NOT NULL AND attempt_date IS NOT NULL FROM public.dsa_problem_progress WHERE user_id = 'e1111111-1111-1111-1111-111111111111' AND question_id = 'd1000000-0000-4000-8000-000000000001'),
  'Explicitly setting solved populates solved_at and attempt_date'
);

UPDATE public.dsa_problem_progress
SET tracker_status = 'review'
WHERE user_id = 'e1111111-1111-1111-1111-111111111111'
  AND question_id = 'd1000000-0000-4000-8000-000000000001';

SELECT is(
  (SELECT solved_at FROM public.dsa_problem_progress WHERE user_id = 'e1111111-1111-1111-1111-111111111111' AND question_id = 'd1000000-0000-4000-8000-000000000001'),
  NULL::TIMESTAMPTZ,
  'Switching status from solved to review clears solved_at'
);

INSERT INTO public.bookmarks (user_id, target_type, question_id)
VALUES (
  'e1111111-1111-1111-1111-111111111111',
  'question',
  'd1000000-0000-4000-8000-000000000001'
);

SELECT is(
  (SELECT count(*)::INTEGER FROM public.bookmarks WHERE user_id = 'e1111111-1111-1111-1111-111111111111' AND question_id = 'd1000000-0000-4000-8000-000000000001'),
  1,
  'Student can bookmark a 100 DSA collection problem'
);

-- 13-14. Student 2 cannot read or write Student 1 tracker progress
SELECT set_config('request.jwt.claim.sub', 'e2222222-2222-2222-2222-222222222222', true);

SELECT is(
  (SELECT count(*)::INTEGER FROM public.dsa_problem_progress WHERE user_id = 'e1111111-1111-1111-1111-111111111111'),
  0,
  'Student 2 cannot read Student 1 dsa_problem_progress'
);

SELECT throws_like(
  $$INSERT INTO public.dsa_problem_progress (user_id, question_id, tracker_status)
    VALUES ('e1111111-1111-1111-1111-111111111111', 'd1000000-0000-4000-8000-000000000002', 'solved')$$,
  '%row-level security%',
  'Student 2 cannot insert dsa_problem_progress for Student 1'
);

-- 15. Suspended student cannot insert tracker progress
SELECT set_config('request.jwt.claim.sub', 'e3333333-3333-3333-3333-333333333333', true);

SELECT throws_like(
  $$INSERT INTO public.dsa_problem_progress (user_id, question_id, tracker_status)
    VALUES ('e3333333-3333-3333-3333-333333333333', 'd1000000-0000-4000-8000-000000000002', 'in_progress')$$,
  '%row-level security%',
  'Suspended student cannot insert dsa_problem_progress'
);

SELECT * FROM finish();
ROLLBACK;
