-- Phase 13 (Stage 2) Study Planner Schema, RLS, Ownership & Timer RPC pgTAP Tests
BEGIN;

SELECT plan(31);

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
    '81111111-1111-1111-1111-111111111111',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'phase13.student1@example.edu',
    'not-a-real-hash',
    now(),
    '{"full_name": "Phase13 Student One"}'::jsonb,
    now(),
    now()
  ),
  (
    '82222222-2222-2222-2222-222222222222',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'phase13.student2@example.edu',
    'not-a-real-hash',
    now(),
    '{"full_name": "Phase13 Student Two"}'::jsonb,
    now(),
    now()
  ),
  (
    '83333333-3333-3333-3333-333333333333',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'phase13.admin@example.edu',
    'not-a-real-hash',
    now(),
    '{"full_name": "Phase13 Admin"}'::jsonb,
    now(),
    now()
  );

UPDATE public.profiles
SET role = 'admin'
WHERE id = '83333333-3333-3333-3333-333333333333';

-- 1-4. Anon restrictions
SET LOCAL ROLE anon;
SELECT set_config('request.jwt.claim.sub', '', true);
SELECT set_config('request.jwt.claim.role', 'anon', true);

SELECT throws_like(
  $$SELECT count(*) FROM public.study_tasks$$,
  'permission denied%',
  'Anon cannot query study_tasks'
);

SELECT throws_like(
  $$SELECT count(*) FROM public.study_timer_sessions$$,
  'permission denied%',
  'Anon cannot query study_timer_sessions'
);

SELECT throws_like(
  $$SELECT * FROM public.start_study_timer('91111111-1111-1111-1111-111111111111')$$,
  'permission denied%',
  'Anon cannot execute start_study_timer RPC'
);

SELECT throws_like(
  $$SELECT * FROM public.stop_study_timer('92222222-2222-2222-2222-222222222222', false)$$,
  'permission denied%',
  'Anon cannot execute stop_study_timer RPC'
);

RESET ROLE;

-- 5-22. Student 1 constraints, column grants, completion trigger, and timer lifecycle
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '81111111-1111-1111-1111-111111111111', true);
SELECT set_config('request.jwt.claim.role', 'authenticated', true);

SELECT throws_like(
  $$INSERT INTO public.study_tasks (user_id, title, category, scheduled_date) VALUES ('81111111-1111-1111-1111-111111111111', '   ', 'coding', CURRENT_DATE)$$,
  '%study_tasks_title_check%',
  'study_tasks rejects blank titles'
);

SELECT throws_like(
  $$INSERT INTO public.study_tasks (user_id, title, category, scheduled_date) VALUES ('81111111-1111-1111-1111-111111111111', 'Task', 'invalid_cat', CURRENT_DATE)$$,
  '%study_tasks_category_check%',
  'study_tasks rejects unsupported categories'
);

SELECT throws_like(
  $$INSERT INTO public.study_tasks (user_id, title, category, scheduled_date, estimated_duration_minutes) VALUES ('81111111-1111-1111-1111-111111111111', 'Task', 'coding', CURRENT_DATE, 0)$$,
  '%study_tasks_estimated_duration_minutes_check%',
  'study_tasks rejects non-positive estimated_duration_minutes'
);

SELECT throws_like(
  $$INSERT INTO public.study_tasks (user_id, title, category, scheduled_date, actual_duration_minutes) VALUES ('81111111-1111-1111-1111-111111111111', 'Task', 'coding', CURRENT_DATE, -5)$$,
  '%study_tasks_actual_duration_minutes_check%',
  'study_tasks rejects negative actual_duration_minutes'
);

INSERT INTO public.study_tasks (
  id, user_id, title, description, category, priority, status, scheduled_date, start_time, deadline, estimated_duration_minutes
)
VALUES
  (
    '91111111-1111-1111-1111-111111111111',
    '81111111-1111-1111-1111-111111111111',
    'Solve Dynamic Programming Sheet',
    'Complete 5 knapsack variations',
    'coding',
    'high',
    'pending',
    CURRENT_DATE,
    '09:30:00',
    CURRENT_DATE + 2,
    60
  ),
  (
    '91111111-1111-1111-1111-111111111112',
    '81111111-1111-1111-1111-111111111111',
    'Revise OS Scheduling',
    'Review CPU scheduling algorithms',
    'technical',
    'medium',
    'pending',
    CURRENT_DATE,
    NULL,
    NULL,
    45
  ),
  (
    '91111111-1111-1111-1111-111111111113',
    '81111111-1111-1111-1111-111111111111',
    'Cancelled Task',
    '',
    'general',
    'low',
    'cancelled',
    CURRENT_DATE,
    NULL,
    NULL,
    20
  );

SELECT is(
  (SELECT (status || ':' || COALESCE(completed_at::text, 'NULL')) FROM public.study_tasks WHERE id = '91111111-1111-1111-1111-111111111111'),
  'pending:NULL',
  'Pending study task starts with NULL completed_at'
);

UPDATE public.study_tasks
SET status = 'completed'
WHERE id = '91111111-1111-1111-1111-111111111111';

SELECT ok(
  (SELECT completed_at IS NOT NULL FROM public.study_tasks WHERE id = '91111111-1111-1111-1111-111111111111'),
  'completed_at is populated automatically when task is marked completed'
);

UPDATE public.study_tasks
SET status = 'pending'
WHERE id = '91111111-1111-1111-1111-111111111111';

SELECT is(
  (SELECT completed_at FROM public.study_tasks WHERE id = '91111111-1111-1111-1111-111111111111'),
  NULL::TIMESTAMPTZ,
  'completed_at is cleared when a completed task is reopened to pending'
);

SELECT throws_like(
  $$UPDATE public.study_tasks SET user_id = '82222222-2222-2222-2222-222222222222' WHERE id = '91111111-1111-1111-1111-111111111111'$$,
  'permission denied%',
  'Column grant blocks updating study_tasks.user_id'
);

SELECT throws_like(
  $$UPDATE public.study_tasks SET completed_at = now() WHERE id = '91111111-1111-1111-1111-111111111111'$$,
  'permission denied%',
  'Column grant blocks directly mutating study_tasks.completed_at'
);

SELECT throws_like(
  $$INSERT INTO public.study_timer_sessions (user_id, task_id, status, last_resumed_at) VALUES ('81111111-1111-1111-1111-111111111111', '91111111-1111-1111-1111-111111111111', 'running', now())$$,
  'permission denied%',
  'Direct INSERT into study_timer_sessions is denied for authenticated students'
);

-- Timer lifecycle via RPCs
SELECT set_config(
  'app.study_planner_session_1',
  (SELECT id::TEXT FROM public.start_study_timer('91111111-1111-1111-1111-111111111111')),
  true
);

SELECT is(
  (SELECT (s.status || ':' || t.status)
   FROM public.study_timer_sessions s
   JOIN public.study_tasks t ON t.id = s.task_id
   WHERE s.id = current_setting('app.study_planner_session_1')::UUID),
  'running:in_progress',
  'start_study_timer creates running session and transitions pending task to in_progress'
);

SELECT throws_like(
  $$SELECT * FROM public.start_study_timer('91111111-1111-1111-1111-111111111112')$$,
  '%already exists%',
  'Student cannot start a second active timer while one is active'
);

-- Pause and test cancelled task rejection
SELECT is(
  (SELECT status FROM public.pause_study_timer((SELECT id FROM public.study_timer_sessions WHERE user_id = '81111111-1111-1111-1111-111111111111' AND status = 'running'))),
  'paused',
  'pause_study_timer transitions running session to paused'
);

SELECT is(
  (SELECT status FROM public.resume_study_timer((SELECT id FROM public.study_timer_sessions WHERE user_id = '81111111-1111-1111-1111-111111111111' AND status = 'paused'))),
  'running',
  'resume_study_timer transitions paused session back to running'
);

SELECT is(
  (SELECT (session_status || ':' || task_status) FROM public.stop_study_timer((SELECT id FROM public.study_timer_sessions WHERE user_id = '81111111-1111-1111-1111-111111111111' AND status = 'running'), true)),
  'stopped:completed',
  'stop_study_timer stops session and marks task completed when p_mark_completed = true'
);

SELECT throws_like(
  $$SELECT * FROM public.stop_study_timer((SELECT id FROM public.study_timer_sessions WHERE user_id = '81111111-1111-1111-1111-111111111111' ORDER BY created_at DESC LIMIT 1), false)$$,
  '%already been stopped%',
  'stop_study_timer rejects stopping an already-stopped session (prevents duplicate recording)'
);

SELECT throws_like(
  $$SELECT * FROM public.start_study_timer('91111111-1111-1111-1111-111111111113')$$,
  '%cancelled%',
  'start_study_timer rejects cancelled tasks'
);

SELECT is(
  (SELECT status FROM public.start_study_timer('91111111-1111-1111-1111-111111111112')),
  'running',
  'Student can start a new timer on another task after previous session stopped'
);

-- Capture Student 1's active session ID before switching to Student 2 (since RLS hides it from Student 2)
SELECT set_config(
  'app.study_planner_student1_session_2',
  (SELECT id::TEXT FROM public.study_timer_sessions WHERE task_id = '91111111-1111-1111-1111-111111111112' AND status = 'running'),
  true
);

RESET ROLE;

-- 23-28. Student 2 cross-student isolation
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '82222222-2222-2222-2222-222222222222', true);
SELECT set_config('request.jwt.claim.role', 'authenticated', true);

SELECT is(
  (SELECT count(*)::INTEGER FROM public.study_tasks WHERE user_id = '81111111-1111-1111-1111-111111111111'),
  0,
  'Student 2 cannot read Student 1 study_tasks'
);

SELECT is(
  (SELECT count(*)::INTEGER FROM public.study_timer_sessions WHERE user_id = '81111111-1111-1111-1111-111111111111'),
  0,
  'Student 2 cannot read Student 1 study_timer_sessions'
);

SELECT throws_like(
  $$INSERT INTO public.study_tasks (user_id, title, category, scheduled_date) VALUES ('81111111-1111-1111-1111-111111111111', 'Spoofed', 'coding', CURRENT_DATE)$$,
  '%row-level security%',
  'Student 2 cannot insert study_tasks for Student 1'
);

UPDATE public.study_tasks
SET title = 'Tampered'
WHERE id = '91111111-1111-1111-1111-111111111111';

SELECT throws_like(
  $$SELECT * FROM public.start_study_timer('91111111-1111-1111-1111-111111111112')$$,
  '%not found%',
  'Student 2 cannot start timer on Student 1 study task'
);

RESET ROLE;

SELECT is(
  (SELECT title FROM public.study_tasks WHERE id = '91111111-1111-1111-1111-111111111111'),
  'Solve Dynamic Programming Sheet',
  'Student 2 update did not modify Student 1 study task'
);

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '82222222-2222-2222-2222-222222222222', true);
SELECT set_config('request.jwt.claim.role', 'authenticated', true);

SELECT throws_like(
  $$SELECT * FROM public.pause_study_timer(current_setting('app.study_planner_student1_session_2')::UUID)$$,
  '%not found%',
  'Student 2 cannot pause Student 1 timer session'
);

RESET ROLE;

-- 29-30. Inactive student restrictions
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '83333333-3333-3333-3333-333333333333', true);
SELECT set_config('request.jwt.claim.role', 'authenticated', true);
SELECT public.admin_set_user_active('82222222-2222-2222-2222-222222222222', false);
RESET ROLE;

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '82222222-2222-2222-2222-222222222222', true);
SELECT set_config('request.jwt.claim.role', 'authenticated', true);

SELECT throws_like(
  $$INSERT INTO public.study_tasks (user_id, title, category, scheduled_date) VALUES ('82222222-2222-2222-2222-222222222222', 'Blocked', 'coding', CURRENT_DATE)$$,
  '%row-level security%',
  'Inactive student cannot insert study_tasks'
);

SELECT throws_like(
  $$SELECT * FROM public.start_study_timer('91111111-1111-1111-1111-111111111112')$$,
  '%Active account required%',
  'Inactive student cannot execute start_study_timer RPC'
);

RESET ROLE;

-- 31. Admin read access
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '83333333-3333-3333-3333-333333333333', true);
SELECT set_config('request.jwt.claim.role', 'authenticated', true);

SELECT is(
  (SELECT count(*)::INTEGER FROM public.study_tasks WHERE user_id IN ('81111111-1111-1111-1111-111111111111', '82222222-2222-2222-2222-222222222222')),
  3,
  'Admin can read study_tasks for support/moderation'
);

RESET ROLE;

SELECT * FROM finish();
ROLLBACK;
