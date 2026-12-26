-- Phase 11 Aptitude Answer Security, Integrity & Server-Side Evaluation pgTAP Tests
BEGIN;

SELECT plan(29);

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
    '11111111-1111-1111-1111-111111111111',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'phase11.student1@example.edu',
    'not-a-real-hash',
    now(),
    '{"full_name": "Phase11 Student One"}'::jsonb,
    now(),
    now()
  ),
  (
    '22222222-2222-2222-2222-222222222222',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'phase11.student2@example.edu',
    'not-a-real-hash',
    now(),
    '{"full_name": "Phase11 Student Two"}'::jsonb,
    now(),
    now()
  ),
  (
    '33333333-3333-3333-3333-333333333333',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'phase11.admin@example.edu',
    'not-a-real-hash',
    now(),
    '{"full_name": "Phase11 Admin"}'::jsonb,
    now(),
    now()
  );

UPDATE public.profiles
SET role = 'admin'
WHERE id = '33333333-3333-3333-3333-333333333333';

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '33333333-3333-3333-3333-333333333333', true);
SELECT set_config('request.jwt.claim.role', 'authenticated', true);

INSERT INTO public.questions (id, slug, title, prompt, domain, difficulty, options, is_published, created_by)
VALUES
  (
    '44444444-4444-4444-4444-444444444441',
    'apt-percent-test',
    'Percentage Increase',
    'What is 25% of 200?',
    'aptitude',
    'easy',
    '{"category": "Quantitative Aptitude", "choices": [{"id": "a", "text": "25"}, {"id": "b", "text": "50"}, {"id": "c", "text": "75"}, {"id": "d", "text": "100"}]}'::jsonb,
    true,
    '33333333-3333-3333-3333-333333333333'
  ),
  (
    '44444444-4444-4444-4444-444444444442',
    'apt-draft-test',
    'Draft Aptitude',
    'Unpublished prompt.',
    'aptitude',
    'medium',
    '{"category": "Logical Reasoning", "choices": [{"id": "a", "text": "Yes"}, {"id": "b", "text": "No"}]}'::jsonb,
    false,
    '33333333-3333-3333-3333-333333333333'
  ),
  (
    '44444444-4444-4444-4444-444444444443',
    'coding-not-aptitude',
    'Two Sum',
    'Coding prompt.',
    'coding',
    'easy',
    '{}'::jsonb,
    true,
    '33333333-3333-3333-3333-333333333333'
  ),
  (
    '44444444-4444-4444-4444-444444444444',
    'apt-draft-bypass-test',
    'Draft Bypass Check',
    'What is 10 + 15?',
    'aptitude',
    'easy',
    '{"category": "Quantitative Aptitude", "choices": [{"id": "a", "text": "20"}, {"id": "b", "text": "25"}]}'::jsonb,
    true,
    '33333333-3333-3333-3333-333333333333'
  );

-- Verify DB constraint rejects answer-key metadata inside public questions.options JSONB
SELECT throws_like(
  $$INSERT INTO public.questions (slug, title, prompt, domain, difficulty, options, is_published) VALUES ('apt-bad-meta', 'Bad Meta', 'Prompt', 'aptitude', 'easy', '{"correct_option_id":"a","choices":[{"id":"a","text":"1"}]}'::jsonb, true)$$,
  '%chk_questions_aptitude_no_answer_keys%',
  'questions.options constraint blocks storing answer-key metadata in aptitude questions'
);

-- Verify trigger rejects invalid correct_option_id or non-aptitude answer keys
SELECT throws_like(
  $$INSERT INTO public.aptitude_answer_keys (question_id, correct_option_id, explanation) VALUES ('44444444-4444-4444-4444-444444444441', 'z', 'Invalid option')$$,
  '%valid option ID%',
  'aptitude_answer_keys trigger rejects option ID not present on question'
);

SELECT throws_like(
  $$INSERT INTO public.aptitude_answer_keys (question_id, correct_option_id, explanation) VALUES ('44444444-4444-4444-4444-444444444443', 'a', 'Wrong domain')$$,
  '%aptitude questions%',
  'aptitude_answer_keys trigger rejects non-aptitude questions'
);

INSERT INTO public.aptitude_answer_keys (question_id, correct_option_id, explanation)
VALUES
  ('44444444-4444-4444-4444-444444444441', 'b', '25% of 200 is 0.25 * 200 = 50.'),
  ('44444444-4444-4444-4444-444444444442', 'a', 'Draft explanation.'),
  ('44444444-4444-4444-4444-444444444444', 'b', '10 + 15 = 25.');

SELECT is(
  (SELECT count(*)::INTEGER FROM public.aptitude_answer_keys WHERE question_id IN ('44444444-4444-4444-4444-444444444441', '44444444-4444-4444-4444-444444444442', '44444444-4444-4444-4444-444444444444')),
  3,
  'Admin can insert and read valid aptitude_answer_keys'
);

RESET ROLE;

-- 1. Anon restrictions
SET LOCAL ROLE anon;
SELECT set_config('request.jwt.claim.sub', '', true);
SELECT set_config('request.jwt.claim.role', 'anon', true);

SELECT throws_like(
  $$SELECT count(*) FROM public.aptitude_answer_keys$$,
  'permission denied%',
  'Anon cannot query aptitude_answer_keys'
);

SELECT throws_like(
  $$SELECT * FROM public.submit_aptitude_answer('44444444-4444-4444-4444-444444444441', 'b', 10)$$,
  'permission denied%',
  'Anon cannot execute submit_aptitude_answer RPC'
);

SELECT throws_like(
  $$SELECT * FROM public.get_aptitude_question_feedback('44444444-4444-4444-4444-444444444441')$$,
  'permission denied%',
  'Anon cannot execute get_aptitude_question_feedback RPC'
);

RESET ROLE;

-- 2. Student 1 answer-key protection, validation, grading, and mutation guards
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', true);
SELECT set_config('request.jwt.claim.role', 'authenticated', true);

SELECT is(
  (SELECT count(*)::INTEGER FROM public.aptitude_answer_keys),
  0,
  'Student cannot read aptitude_answer_keys directly'
);

SELECT throws_like(
  $$SELECT answer_explanation FROM public.questions WHERE id = '44444444-4444-4444-4444-444444444441'$$,
  'permission denied%',
  'Student cannot select questions.answer_explanation directly'
);

SELECT throws_like(
  $$INSERT INTO public.aptitude_answer_keys (question_id, correct_option_id, explanation) VALUES ('44444444-4444-4444-4444-444444444441', 'a', 'hack')$$,
  '%row-level security%',
  'Student cannot insert into aptitude_answer_keys'
);

SELECT throws_like(
  $$SELECT * FROM public.get_aptitude_question_feedback('44444444-4444-4444-4444-444444444441')$$,
  '%Submit an evaluated attempt before viewing answer feedback%',
  'Student cannot retrieve feedback before submitting an attempt'
);

-- Student cannot forge solved/scored/evaluated_at attempts directly
SELECT throws_like(
  $$INSERT INTO public.practice_attempts (user_id, question_id, status, score, submitted_answer) VALUES ('11111111-1111-1111-1111-111111111111', '44444444-4444-4444-4444-444444444441', 'solved', 100, 'b')$$,
  '%server-side%',
  'Student cannot directly forge solved/scored aptitude attempts'
);

SELECT throws_like(
  $$INSERT INTO public.practice_attempts (user_id, question_id, status, score, is_correct, evaluated_at, submitted_answer) VALUES ('11111111-1111-1111-1111-111111111111', '44444444-4444-4444-4444-444444444441', 'solved', 100, true, now(), 'b')$$,
  '%server-side%',
  'Student cannot directly set is_correct or evaluated_at on practice_attempts'
);

-- Draft record cannot bypass get_aptitude_question_feedback authorization
INSERT INTO public.practice_attempts (user_id, question_id, status, score, submitted_answer)
VALUES ('11111111-1111-1111-1111-111111111111', '44444444-4444-4444-4444-444444444444', 'attempted', NULL, 'a');

SELECT throws_like(
  $$SELECT * FROM public.get_aptitude_question_feedback('44444444-4444-4444-4444-444444444444')$$,
  '%Submit an evaluated attempt before viewing answer feedback%',
  'Draft practice_attempts record cannot bypass get_aptitude_question_feedback authorization'
);

-- Invalid inputs rejected by submit_aptitude_answer
SELECT throws_like(
  $$SELECT * FROM public.submit_aptitude_answer('99999999-9999-9999-9999-999999999999', 'a', 15)$$,
  '%not found%',
  'submit_aptitude_answer rejects nonexistent question IDs'
);

SELECT throws_like(
  $$SELECT * FROM public.submit_aptitude_answer('44444444-4444-4444-4444-444444444441', 'z', 15)$$,
  '%not valid%',
  'submit_aptitude_answer rejects option IDs absent from question choices'
);

SELECT throws_like(
  $$SELECT * FROM public.submit_aptitude_answer('44444444-4444-4444-4444-444444444442', 'a', 15)$$,
  '%not found%',
  'submit_aptitude_answer rejects unpublished aptitude questions'
);

SELECT throws_like(
  $$SELECT * FROM public.submit_aptitude_answer('44444444-4444-4444-4444-444444444443', 'a', 15)$$,
  '%not found%',
  'submit_aptitude_answer rejects non-aptitude questions'
);

-- Negative elapsed time clamped to 0 and incorrect submission returns score=0 status=attempted
SELECT is(
  (SELECT (is_correct::text || ':' || status || ':' || score::text || ':' || correct_option_id || ':' || time_spent_seconds::text) FROM public.submit_aptitude_answer('44444444-4444-4444-4444-444444444441', 'a', -10)),
  'false:attempted:0:b:0',
  'Incorrect submission grades false with score 0, status attempted, and clamps negative seconds'
);

-- Feedback RPC works after genuine evaluated attempt
SELECT is(
  (SELECT correct_option_id FROM public.get_aptitude_question_feedback('44444444-4444-4444-4444-444444444441')),
  'b',
  'get_aptitude_question_feedback returns key after evaluated attempt'
);

-- Feedback RPC denies unpublished questions
SELECT throws_like(
  $$SELECT * FROM public.get_aptitude_question_feedback('44444444-4444-4444-4444-444444444442')$$,
  '%not found%',
  'get_aptitude_question_feedback denies unpublished aptitude questions'
);

-- Student cannot update verified scores, statuses, or submitted_answer after evaluation
SELECT throws_like(
  $$UPDATE public.practice_attempts SET status = 'solved', score = 100, submitted_answer = 'b' WHERE user_id = '11111111-1111-1111-1111-111111111111' AND question_id = '44444444-4444-4444-4444-444444444441'$$,
  '%cannot be modified%',
  'Student cannot update verified aptitude attempt score, status, or answer'
);

-- Correct submission returns true + stores solved/100/is_correct=true
SELECT is(
  (SELECT (is_correct::text || ':' || status || ':' || score::text) FROM public.submit_aptitude_answer('44444444-4444-4444-4444-444444444441', 'b', 18)),
  'true:solved:100',
  'Correct aptitude submission grades as true with score 100 and status solved'
);

SELECT is(
  (SELECT count(*)::INTEGER FROM public.practice_attempts WHERE user_id = '11111111-1111-1111-1111-111111111111' AND question_id = '44444444-4444-4444-4444-444444444441' AND evaluated_at IS NOT NULL),
  2,
  'Both evaluated aptitude attempts are preserved in practice_attempts'
);

RESET ROLE;

-- 3. Student 2 ownership & isolation
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', true);
SELECT set_config('request.jwt.claim.role', 'authenticated', true);

SELECT is(
  (SELECT count(*)::INTEGER FROM public.practice_attempts WHERE user_id = '11111111-1111-1111-1111-111111111111'),
  0,
  'Student 2 cannot read Student 1 practice_attempts'
);

SELECT throws_like(
  $$INSERT INTO public.practice_attempts (user_id, question_id, status, submitted_answer) VALUES ('11111111-1111-1111-1111-111111111111', '44444444-4444-4444-4444-444444444441', 'attempted', 'a')$$,
  '%row-level security%',
  'Student 2 cannot insert practice_attempts for Student 1'
);

SELECT throws_like(
  $$SELECT * FROM public.get_aptitude_question_feedback('44444444-4444-4444-4444-444444444441')$$,
  '%Submit an evaluated attempt before viewing answer feedback%',
  'Student 2 cannot retrieve feedback based on Student 1 attempt'
);

RESET ROLE;

-- 4. Inactive student blocked from both RPCs
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '33333333-3333-3333-3333-333333333333', true);
SELECT set_config('request.jwt.claim.role', 'authenticated', true);
SELECT public.admin_set_user_active('22222222-2222-2222-2222-222222222222', false);
RESET ROLE;

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', true);
SELECT set_config('request.jwt.claim.role', 'authenticated', true);

SELECT throws_like(
  $$SELECT * FROM public.submit_aptitude_answer('44444444-4444-4444-4444-444444444441', 'b', 10)$$,
  '%Active account required%',
  'Inactive student cannot execute submit_aptitude_answer RPC'
);

SELECT throws_like(
  $$SELECT * FROM public.get_aptitude_question_feedback('44444444-4444-4444-4444-444444444441')$$,
  '%Active account required%',
  'Inactive student cannot execute get_aptitude_question_feedback RPC'
);

RESET ROLE;

SELECT * FROM finish();
ROLLBACK;
