-- Phase 12 (Stage 2) Technical & HR Interview Preparation Security & RLS pgTAP Tests
BEGIN;

SELECT plan(34);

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
    '51111111-1111-1111-1111-111111111111',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'phase12.student1@example.edu',
    'not-a-real-hash',
    now(),
    '{"full_name": "Phase12 Student One"}'::jsonb,
    now(),
    now()
  ),
  (
    '52222222-2222-2222-2222-222222222222',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'phase12.student2@example.edu',
    'not-a-real-hash',
    now(),
    '{"full_name": "Phase12 Student Two"}'::jsonb,
    now(),
    now()
  ),
  (
    '53333333-3333-3333-3333-333333333333',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'phase12.admin@example.edu',
    'not-a-real-hash',
    now(),
    '{"full_name": "Phase12 Admin"}'::jsonb,
    now(),
    now()
  );

UPDATE public.profiles
SET role = 'admin'
WHERE id = '53333333-3333-3333-3333-333333333333';

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '53333333-3333-3333-3333-333333333333', true);
SELECT set_config('request.jwt.claim.role', 'authenticated', true);

INSERT INTO public.questions (id, slug, title, prompt, domain, difficulty, options, is_published, created_by)
VALUES
  (
    '61111111-1111-1111-1111-111111111111',
    'tech-os-deadlock',
    'Deadlock Conditions in Operating Systems',
    'Explain the four Coffman conditions required for a deadlock.',
    'technical',
    'medium',
    '{"category_group": "Programming and Computer Science", "topic": "Operating Systems", "question_type": "Conceptual", "estimated_minutes": 10}'::jsonb,
    true,
    '53333333-3333-3333-3333-333333333333'
  ),
  (
    '61111111-1111-1111-1111-111111111112',
    'hr-conflict-resolution',
    'Handling Team Conflict',
    'Describe a time you resolved a disagreement with a teammate.',
    'hr',
    'easy',
    '{"topic": "Conflict resolution", "question_type": "Behavioral (STAR)", "star_applicable": true, "purpose": "Assess communication and maturity."}'::jsonb,
    true,
    '53333333-3333-3333-3333-333333333333'
  ),
  (
    '61111111-1111-1111-1111-111111111113',
    'sys-caching-redis',
    'Cache Invalidation Strategies',
    'Compare write-through, write-back, and cache-aside caching patterns.',
    'system-design',
    'hard',
    '{"category_group": "Advanced Preparation", "topic": "Caching and Redis", "question_type": "Architecture & Design", "estimated_minutes": 15}'::jsonb,
    true,
    '53333333-3333-3333-3333-333333333333'
  ),
  (
    '61111111-1111-1111-1111-111111111114',
    'tech-draft-unpublished',
    'Draft Interview Question',
    'Unpublished prompt.',
    'technical',
    'easy',
    '{"topic": "SQL"}'::jsonb,
    false,
    '53333333-3333-3333-3333-333333333333'
  ),
  (
    '61111111-1111-1111-1111-111111111115',
    'apt-cross-domain-check',
    'Aptitude Isolation Check',
    'What is 10% of 50?',
    'aptitude',
    'easy',
    '{"category": "Quantitative Aptitude", "choices": [{"id": "a", "text": "5"}, {"id": "b", "text": "10"}]}'::jsonb,
    true,
    '53333333-3333-3333-3333-333333333333'
  ),
  (
    '61111111-1111-1111-1111-111111111116',
    'coding-cross-domain-check',
    'Coding Isolation Check',
    'Reverse a string.',
    'coding',
    'easy',
    '{}'::jsonb,
    true,
    '53333333-3333-3333-3333-333333333333'
  );

-- 1-2. Public questions.options constraint blocks embedding reference answers
SELECT throws_like(
  $$INSERT INTO public.questions (slug, title, prompt, domain, difficulty, options, is_published) VALUES ('tech-leak', 'Leak', 'Prompt', 'technical', 'easy', '{"reference_answer":"secret"}'::jsonb, true)$$,
  '%chk_questions_interview_no_ref_answers%',
  'questions.options constraint blocks reference_answer in technical questions'
);

SELECT throws_like(
  $$INSERT INTO public.questions (slug, title, prompt, domain, difficulty, options, is_published) VALUES ('hr-leak', 'Leak HR', 'Prompt', 'hr', 'easy', '{"sample_response":"secret"}'::jsonb, true)$$,
  '%chk_questions_interview_no_ref_answers%',
  'questions.options constraint blocks sample_response in hr questions'
);

-- 3-4. Domain trigger prevents attaching interview_reference_answers to aptitude or coding
SELECT throws_like(
  $$INSERT INTO public.interview_reference_answers (question_id, reference_answer) VALUES ('61111111-1111-1111-1111-111111111115', 'Not allowed')$$,
  '%technical, hr, or system-design%',
  'interview_reference_answers rejects aptitude questions'
);

SELECT throws_like(
  $$INSERT INTO public.interview_reference_answers (question_id, reference_answer) VALUES ('61111111-1111-1111-1111-111111111116', 'Not allowed')$$,
  '%technical, hr, or system-design%',
  'interview_reference_answers rejects coding questions'
);

INSERT INTO public.interview_reference_answers (question_id, reference_answer, key_points, sample_code, star_sample)
VALUES
  (
    '61111111-1111-1111-1111-111111111111',
    'Mutual exclusion, Hold and wait, No preemption, and Circular wait.',
    '["All 4 conditions must hold simultaneously", "Breaking any one condition prevents deadlock"]'::jsonb,
    NULL,
    NULL
  ),
  (
    '61111111-1111-1111-1111-111111111112',
    'Focus on active listening, objective criteria, and team outcome.',
    '["Stay respectful", "Highlight resolution and learning"]'::jsonb,
    NULL,
    '{"situation": "API contract mismatch", "task": "Align frontend and backend", "action": "Paired on OpenAPI schema", "result": "Delivered on time"}'::jsonb
  ),
  (
    '61111111-1111-1111-1111-111111111113',
    'Cache-aside loads lazily; write-through updates cache and DB synchronously.',
    '["Discuss TTL and stampede prevention"]'::jsonb,
    '{"language": "javascript", "code": "const hit = await redis.get(key);"}'::jsonb,
    NULL
  );

INSERT INTO public.aptitude_answer_keys (question_id, correct_option_id, explanation)
VALUES ('61111111-1111-1111-1111-111111111115', 'a', '10% of 50 is 5.');

-- 5. Admin access
SELECT is(
  (SELECT count(*)::INTEGER FROM public.interview_reference_answers WHERE question_id IN ('61111111-1111-1111-1111-111111111111', '61111111-1111-1111-1111-111111111112', '61111111-1111-1111-1111-111111111113')),
  3,
  'Admin can insert and read interview_reference_answers'
);

RESET ROLE;

-- 6-8. Anonymous access restrictions
SET LOCAL ROLE anon;
SELECT set_config('request.jwt.claim.sub', '', true);
SELECT set_config('request.jwt.claim.role', 'anon', true);

SELECT throws_like(
  $$SELECT count(*) FROM public.interview_reference_answers$$,
  'permission denied%',
  'Anon cannot query interview_reference_answers'
);

SELECT throws_like(
  $$SELECT count(*) FROM public.questions$$,
  'permission denied%',
  'Anon cannot query questions'
);

SELECT throws_like(
  $$SELECT * FROM public.get_interview_question_reference('61111111-1111-1111-1111-111111111111')$$,
  'permission denied%',
  'Anon cannot execute get_interview_question_reference RPC'
);

RESET ROLE;

-- 9-27. Student 1 reference-answer security, Phase 11 preservation, and response integrity
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '51111111-1111-1111-1111-111111111111', true);
SELECT set_config('request.jwt.claim.role', 'authenticated', true);

SELECT is(
  (SELECT count(*)::INTEGER FROM public.interview_reference_answers),
  0,
  'Student 1 cannot read interview_reference_answers directly'
);

SELECT throws_like(
  $$INSERT INTO public.interview_reference_answers (question_id, reference_answer) VALUES ('61111111-1111-1111-1111-111111111111', 'hack')$$,
  '%row-level security%',
  'Student 1 cannot insert into interview_reference_answers'
);

SELECT throws_like(
  $$SELECT answer_explanation FROM public.questions WHERE id = '61111111-1111-1111-1111-111111111111'$$,
  'permission denied%',
  'Student 1 still cannot select questions.answer_explanation'
);

SELECT is(
  (SELECT count(*)::INTEGER FROM public.aptitude_answer_keys),
  0,
  'Student 1 still cannot read aptitude_answer_keys directly'
);

SELECT is(
  (SELECT reference_answer FROM public.get_interview_question_reference('61111111-1111-1111-1111-111111111111')),
  'Mutual exclusion, Hold and wait, No preemption, and Circular wait.',
  'get_interview_question_reference returns reference answer for published technical question'
);

SELECT is(
  (SELECT (star_sample ->> 'situation') FROM public.get_interview_question_reference('61111111-1111-1111-1111-111111111112')),
  'API contract mismatch',
  'get_interview_question_reference returns STAR sample for published hr question'
);

SELECT is(
  (SELECT domain FROM public.get_interview_question_reference('61111111-1111-1111-1111-111111111113')),
  'system-design',
  'get_interview_question_reference returns reference answer for published system-design question'
);

SELECT throws_like(
  $$SELECT * FROM public.get_interview_question_reference('61111111-1111-1111-1111-111111111114')$$,
  '%not found%',
  'get_interview_question_reference rejects unpublished interview questions'
);

SELECT throws_like(
  $$SELECT * FROM public.get_interview_question_reference('61111111-1111-1111-1111-111111111115')$$,
  '%not found%',
  'get_interview_question_reference rejects aptitude questions'
);

SELECT throws_like(
  $$SELECT * FROM public.get_interview_question_reference('61111111-1111-1111-1111-111111111116')$$,
  '%not found%',
  'get_interview_question_reference rejects coding questions'
);

SELECT throws_like(
  $$SELECT * FROM public.get_interview_question_reference('99999999-9999-9999-9999-999999999999')$$,
  '%not found%',
  'get_interview_question_reference rejects nonexistent question IDs'
);

-- Student 1 writes personal draft response and marks it reviewed
INSERT INTO public.practice_attempts (id, user_id, question_id, status, submitted_answer, time_spent_seconds)
VALUES (
  '71111111-1111-1111-1111-111111111111',
  '51111111-1111-1111-1111-111111111111',
  '61111111-1111-1111-1111-111111111111',
  'attempted',
  '{"mode":"text","answer":"Draft notes on Coffman conditions"}',
  120
);

UPDATE public.practice_attempts
SET status = 'reviewed',
    submitted_answer = '{"mode":"text","answer":"Updated final notes on Coffman conditions"}'
WHERE id = '71111111-1111-1111-1111-111111111111';

SELECT is(
  (SELECT status FROM public.practice_attempts WHERE id = '71111111-1111-1111-1111-111111111111'),
  'reviewed',
  'Student 1 can save attempted interview response and update it to reviewed'
);

SELECT throws_like(
  $$INSERT INTO public.practice_attempts (user_id, question_id, status, submitted_answer) VALUES ('51111111-1111-1111-1111-111111111111', '61111111-1111-1111-1111-111111111112', 'solved', 'fake')$$,
  '%attempted or reviewed%',
  'Student 1 cannot insert solved status on interview question'
);

SELECT throws_like(
  $$INSERT INTO public.practice_attempts (user_id, question_id, status, score, submitted_answer) VALUES ('51111111-1111-1111-1111-111111111111', '61111111-1111-1111-1111-111111111112', 'reviewed', 100, 'fake')$$,
  '%not permitted%',
  'Student 1 cannot insert non-null score on interview question'
);

SELECT throws_like(
  $$UPDATE public.practice_attempts SET status = 'solved' WHERE id = '71111111-1111-1111-1111-111111111111'$$,
  '%attempted or reviewed%',
  'Student 1 cannot update interview response to solved status'
);

SELECT throws_like(
  $$UPDATE public.practice_attempts SET score = 95 WHERE id = '71111111-1111-1111-1111-111111111111'$$,
  '%not permitted%',
  'Student 1 cannot update interview response with non-null score'
);

SELECT throws_like(
  $$INSERT INTO public.practice_attempts (user_id, question_id, status, submitted_answer) VALUES ('51111111-1111-1111-1111-111111111111', '61111111-1111-1111-1111-111111111114', 'attempted', 'draft')$$,
  '%row-level security%',
  'Student 1 cannot submit response for unpublished interview question'
);

INSERT INTO public.bookmarks (user_id, target_type, question_id)
VALUES ('51111111-1111-1111-1111-111111111111', 'question', '61111111-1111-1111-1111-111111111112');

SELECT is(
  (SELECT count(*)::INTEGER FROM public.bookmarks WHERE user_id = '51111111-1111-1111-1111-111111111111' AND question_id = '61111111-1111-1111-1111-111111111112'),
  1,
  'Student 1 can bookmark published interview questions'
);

SELECT throws_like(
  $$INSERT INTO public.bookmarks (user_id, target_type, question_id) VALUES ('51111111-1111-1111-1111-111111111111', 'question', '61111111-1111-1111-1111-111111111114')$$,
  '%row-level security%',
  'Student 1 cannot bookmark unpublished interview question'
);

RESET ROLE;

-- 28-31. Student 2 cross-student isolation
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '52222222-2222-2222-2222-222222222222', true);
SELECT set_config('request.jwt.claim.role', 'authenticated', true);

SELECT is(
  (SELECT count(*)::INTEGER FROM public.practice_attempts WHERE user_id = '51111111-1111-1111-1111-111111111111'),
  0,
  'Student 2 cannot read Student 1 interview responses'
);

SELECT is(
  (SELECT count(*)::INTEGER FROM public.bookmarks WHERE user_id = '51111111-1111-1111-1111-111111111111'),
  0,
  'Student 2 cannot read Student 1 interview bookmarks'
);

SELECT throws_like(
  $$INSERT INTO public.practice_attempts (user_id, question_id, status, submitted_answer) VALUES ('51111111-1111-1111-1111-111111111111', '61111111-1111-1111-1111-111111111111', 'attempted', 'spoof')$$,
  '%row-level security%',
  'Student 2 cannot insert interview response for Student 1'
);

UPDATE public.practice_attempts
SET submitted_answer = 'tampered'
WHERE id = '71111111-1111-1111-1111-111111111111';

RESET ROLE;

SELECT is(
  (SELECT submitted_answer FROM public.practice_attempts WHERE id = '71111111-1111-1111-1111-111111111111'),
  '{"mode":"text","answer":"Updated final notes on Coffman conditions"}',
  'Student 2 update cannot modify Student 1 interview response'
);

-- 32-34. Inactive student restrictions
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '53333333-3333-3333-3333-333333333333', true);
SELECT set_config('request.jwt.claim.role', 'authenticated', true);
SELECT public.admin_set_user_active('52222222-2222-2222-2222-222222222222', false);
RESET ROLE;

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '52222222-2222-2222-2222-222222222222', true);
SELECT set_config('request.jwt.claim.role', 'authenticated', true);

SELECT throws_like(
  $$SELECT * FROM public.get_interview_question_reference('61111111-1111-1111-1111-111111111111')$$,
  '%Active account required%',
  'Inactive student cannot execute get_interview_question_reference RPC'
);

SELECT throws_like(
  $$INSERT INTO public.practice_attempts (user_id, question_id, status, submitted_answer) VALUES ('52222222-2222-2222-2222-222222222222', '61111111-1111-1111-1111-111111111111', 'attempted', 'inactive')$$,
  '%row-level security%',
  'Inactive student cannot insert interview response'
);

SELECT is(
  (SELECT count(*)::INTEGER FROM public.questions WHERE domain IN ('technical', 'hr', 'system-design')),
  0,
  'Inactive student cannot read published interview questions'
);

RESET ROLE;

SELECT * FROM finish();
ROLLBACK;
