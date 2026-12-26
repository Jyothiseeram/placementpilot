-- Company Applications, Skill Gap Analysis, Personalized Roadmaps & RLS pgTAP Tests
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
    'a1111111-1111-1111-1111-111111111111',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'ca.student1@example.edu',
    'not-a-real-hash',
    now(),
    '{"full_name": "CA Student One"}'::jsonb,
    now(),
    now()
  ),
  (
    'b2222222-2222-2222-2222-222222222222',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'ca.student2@example.edu',
    'not-a-real-hash',
    now(),
    '{"full_name": "CA Student Two"}'::jsonb,
    now(),
    now()
  ),
  (
    'c3333333-3333-3333-3333-333333333333',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'ca.admin@example.edu',
    'not-a-real-hash',
    now(),
    '{"full_name": "CA Admin"}'::jsonb,
    now(),
    now()
  );

UPDATE public.profiles
SET role = 'admin'
WHERE id = 'c3333333-3333-3333-3333-333333333333';

-- 1-5. Anon restrictions
SET LOCAL ROLE anon;
SELECT set_config('request.jwt.claim.sub', '', true);
SELECT set_config('request.jwt.claim.role', 'anon', true);

SELECT throws_like(
  $$SELECT count(*) FROM public.company_applications$$,
  'permission denied%',
  'Anon cannot query company_applications'
);

SELECT throws_like(
  $$SELECT count(*) FROM public.application_skills$$,
  'permission denied%',
  'Anon cannot query application_skills'
);

SELECT throws_like(
  $$SELECT count(*) FROM public.application_roadmaps$$,
  'permission denied%',
  'Anon cannot query application_roadmaps'
);

SELECT throws_like(
  $$SELECT count(*) FROM public.application_roadmap_topics$$,
  'permission denied%',
  'Anon cannot query application_roadmap_topics'
);

SELECT throws_like(
  $$SELECT * FROM public.reorder_application_rounds('11111111-0000-0000-0000-000000000001', ARRAY['21111111-0000-0000-0000-000000000001']::UUID[])$$,
  'permission denied%',
  'Anon cannot execute reorder_application_rounds RPC'
);

RESET ROLE;

-- 6-19. Student 1 authorized workflow, composite FKs, triggers, duplicate event guard, and round reorder
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', 'a1111111-1111-1111-1111-111111111111', true);
SELECT set_config('request.jwt.claim.role', 'authenticated', true);

SELECT ok(
  (SELECT count(*)::INTEGER FROM public.canonical_skills) >= 20,
  'Active student can read seeded canonical_skills'
);

INSERT INTO public.company_applications (
  id, user_id, company_name, job_role, employment_type, application_status, job_description
)
VALUES
  (
    '11111111-0000-0000-0000-000000000001',
    'a1111111-1111-1111-1111-111111111111',
    'Microsoft',
    'Software Development Engineer',
    'full_time',
    'applied',
    'Build scalable services using DSA, OOP, DBMS, and System Design.'
  ),
  (
    '11111111-0000-0000-0000-000000000002',
    'a1111111-1111-1111-1111-111111111111',
    'Google',
    'SWE Intern',
    'internship',
    'interested',
    'Strong DSA and OS fundamentals.'
  );

INSERT INTO public.application_skills (
  id, application_id, canonical_skill_id, skill_name, category, requirement_type, priority, source
)
VALUES
  (
    '31111111-0000-0000-0000-000000000001',
    '11111111-0000-0000-0000-000000000001',
    (SELECT id FROM public.canonical_skills WHERE slug = 'dsa'),
    'Data Structures and Algorithms',
    'dsa',
    'required',
    'critical',
    'ai_extracted'
  ),
  (
    '31111111-0000-0000-0000-000000000002',
    '11111111-0000-0000-0000-000000000002',
    (SELECT id FROM public.canonical_skills WHERE slug = 'operating-systems'),
    'Operating Systems',
    'cs_fundamentals',
    'required',
    'high',
    'manual'
  );

INSERT INTO public.application_rounds (
  id, application_id, round_name, round_type, round_order, expected_difficulty
)
VALUES
  (
    '21111111-0000-0000-0000-000000000001',
    '11111111-0000-0000-0000-000000000001',
    'Online Assessment',
    'online_assessment',
    1,
    'medium'
  ),
  (
    '21111111-0000-0000-0000-000000000002',
    '11111111-0000-0000-0000-000000000001',
    'Technical Interview 1',
    'technical_interview_1',
    2,
    'hard'
  );

INSERT INTO public.application_round_skills (application_id, round_id, skill_id)
VALUES (
  '11111111-0000-0000-0000-000000000001',
  '21111111-0000-0000-0000-000000000001',
  '31111111-0000-0000-0000-000000000001'
);

-- Cross-application FK guard on application_round_skills
SELECT throws_like(
  $$INSERT INTO public.application_round_skills (application_id, round_id, skill_id) VALUES ('11111111-0000-0000-0000-000000000001', '21111111-0000-0000-0000-000000000001', '31111111-0000-0000-0000-000000000002')$$,
  '%fk_round_skills_skill_matches_app%',
  'Composite FK rejects linking round from App 1 to skill from App 2'
);

-- Reorder rounds RPC
SELECT is(
  (SELECT array_agg(id ORDER BY round_order ASC) FROM public.reorder_application_rounds(
    '11111111-0000-0000-0000-000000000001',
    ARRAY['21111111-0000-0000-0000-000000000002', '21111111-0000-0000-0000-000000000001']::UUID[]
  )),
  ARRAY['21111111-0000-0000-0000-000000000002'::UUID, '21111111-0000-0000-0000-000000000001'::UUID],
  'reorder_application_rounds reorders rounds transactionally without order collision'
);

INSERT INTO public.application_skill_assessments (
  application_id, skill_id, learning_status, evidence_summary, evidence_source, identified_gap, recommended_action
)
VALUES (
  '11111111-0000-0000-0000-000000000001',
  '31111111-0000-0000-0000-000000000001',
  'partially_mastered',
  'Solved 1 easy problem',
  'coding_practice',
  'Needs medium/hard graph and DP practice',
  'Solve 4 medium DSA problems'
);

INSERT INTO public.application_roadmaps (id, application_id, user_id, generation_version)
VALUES (
  '41111111-0000-0000-0000-000000000001',
  '11111111-0000-0000-0000-000000000001',
  'a1111111-1111-1111-1111-111111111111',
  1
);

INSERT INTO public.application_roadmap_modules (id, roadmap_id, phase_key, title, sequence_order, priority)
VALUES (
  '51111111-0000-0000-0000-000000000001',
  '41111111-0000-0000-0000-000000000001',
  'advanced_practice',
  'Phase 4: Advanced Practice',
  1,
  'critical'
);

INSERT INTO public.application_roadmap_topics (
  id, module_id, roadmap_id, application_id, skill_id, topic_name, learning_status, priority, sequence_order
)
VALUES (
  '61111111-0000-0000-0000-000000000001',
  '51111111-0000-0000-0000-000000000001',
  '41111111-0000-0000-0000-000000000001',
  '11111111-0000-0000-0000-000000000001',
  '31111111-0000-0000-0000-000000000001',
  'Trees & Graph Traversal',
  'partially_mastered',
  'critical',
  1
);

UPDATE public.application_roadmap_topics
SET is_completed = true
WHERE id = '61111111-0000-0000-0000-000000000001';

SELECT ok(
  (SELECT completion_status = 'completed' AND completed_at IS NOT NULL FROM public.application_roadmap_topics WHERE id = '61111111-0000-0000-0000-000000000001'),
  'Topic completion trigger sets completion_status and completed_at'
);

UPDATE public.application_roadmap_topics
SET is_completed = false, completion_status = 'pending'
WHERE id = '61111111-0000-0000-0000-000000000001';

SELECT is(
  (SELECT completed_at FROM public.application_roadmap_topics WHERE id = '61111111-0000-0000-0000-000000000001'),
  NULL::TIMESTAMPTZ,
  'Topic completion trigger clears completed_at when reopened'
);

INSERT INTO public.application_roadmap_topic_resources (topic_id, resource_title, resource_url, resource_type)
VALUES (
  '61111111-0000-0000-0000-000000000001',
  'PlacementPilot Coding Practice',
  '/app/practice/coding',
  'coding_practice'
);

SELECT is(
  (SELECT count(*)::INTEGER FROM public.application_roadmap_topic_resources WHERE topic_id = '61111111-0000-0000-0000-000000000001'),
  1,
  'Student can create and read resources on own roadmap topic'
);

-- Duplicate event prevention & topic_in_progress event support
INSERT INTO public.roadmap_progress_events (user_id, application_id, topic_id, event_type, event_key)
VALUES (
  'a1111111-1111-1111-1111-111111111111',
  '11111111-0000-0000-0000-000000000001',
  '61111111-0000-0000-0000-000000000001',
  'topic_completed',
  'evt-unique-1'
);

SELECT lives_ok(
  $$INSERT INTO public.roadmap_progress_events (user_id, application_id, topic_id, event_type, event_key) VALUES ('a1111111-1111-1111-1111-111111111111', '11111111-0000-0000-0000-000000000001', '61111111-0000-0000-0000-000000000001', 'topic_in_progress', 'evt-in-progress-1')$$,
  'roadmap_progress_events allows topic_in_progress event_type'
);

SELECT throws_like(
  $$INSERT INTO public.roadmap_progress_events (user_id, application_id, topic_id, event_type, event_key) VALUES ('a1111111-1111-1111-1111-111111111111', '11111111-0000-0000-0000-000000000001', '61111111-0000-0000-0000-000000000001', 'topic_completed', 'evt-unique-1')$$,
  '%uq_roadmap_progress_events_user_key%',
  'Duplicate event_key is rejected for the same user'
);

-- Column grant prevents mutating user_id on company_applications
SELECT throws_like(
  $$UPDATE public.company_applications SET user_id = 'b2222222-2222-2222-2222-222222222222' WHERE id = '11111111-0000-0000-0000-000000000001'$$,
  'permission denied%',
  'Column grant prevents mutating company_applications.user_id'
);

-- Column grant prevents mutating completed_at directly on application_roadmap_topics
SELECT throws_like(
  $$UPDATE public.application_roadmap_topics SET completed_at = now() WHERE id = '61111111-0000-0000-0000-000000000001'$$,
  'permission denied%',
  'Column grant prevents directly mutating application_roadmap_topics.completed_at'
);

-- Global student_skill_progress write & read
INSERT INTO public.student_skill_progress (user_id, canonical_skill_id, global_status, evidence_score)
VALUES (
  'a1111111-1111-1111-1111-111111111111',
  (SELECT id FROM public.canonical_skills WHERE slug = 'dsa'),
  'in_progress',
  45
);

SELECT is(
  (SELECT global_status FROM public.student_skill_progress WHERE user_id = 'a1111111-1111-1111-1111-111111111111'),
  'in_progress',
  'Student 1 can persist global student_skill_progress'
);

-- Student 1 SELECT, UPDATE, and DELETE ownership CRUD on company_applications
SELECT is(
  (SELECT count(*)::INTEGER FROM public.company_applications WHERE user_id = 'a1111111-1111-1111-1111-111111111111'),
  2,
  'Student 1 can select own company_applications'
);

UPDATE public.company_applications
SET application_status = 'interview_scheduled',
    job_location = 'Bengaluru'
WHERE id = '11111111-0000-0000-0000-000000000002';

SELECT is(
  (SELECT application_status || ':' || job_location FROM public.company_applications WHERE id = '11111111-0000-0000-0000-000000000002'),
  'interview_scheduled:Bengaluru',
  'Student 1 can update own company_applications'
);

INSERT INTO public.company_applications (id, user_id, company_name, job_role)
VALUES ('11111111-0000-0000-0000-000000000003', 'a1111111-1111-1111-1111-111111111111', 'TempCorp', 'Temp Role');

DELETE FROM public.company_applications
WHERE id = '11111111-0000-0000-0000-000000000003';

SELECT is(
  (SELECT count(*)::INTEGER FROM public.company_applications WHERE id = '11111111-0000-0000-0000-000000000003'),
  0,
  'Student 1 can delete own company_applications'
);

RESET ROLE;

-- 20-28. Student 2 cannot read, insert, update, or delete Student 1 records or nested rows
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', 'b2222222-2222-2222-2222-222222222222', true);
SELECT set_config('request.jwt.claim.role', 'authenticated', true);

SELECT is(
  (SELECT count(*)::INTEGER FROM public.company_applications),
  0,
  'Student 2 cannot read Student 1 company_applications'
);

SELECT is(
  (SELECT count(*)::INTEGER FROM public.application_skills),
  0,
  'Student 2 cannot read Student 1 application_skills'
);

SELECT is(
  (SELECT count(*)::INTEGER FROM public.application_roadmaps),
  0,
  'Student 2 cannot read Student 1 application_roadmaps'
);

SELECT is(
  (SELECT count(*)::INTEGER FROM public.application_roadmap_topics),
  0,
  'Student 2 cannot read Student 1 application_roadmap_topics'
);

SELECT is(
  (SELECT count(*)::INTEGER FROM public.application_roadmap_topic_resources),
  0,
  'Student 2 cannot read Student 1 topic resources'
);

SELECT throws_like(
  $$INSERT INTO public.company_applications (user_id, company_name, job_role) VALUES ('a1111111-1111-1111-1111-111111111111', 'Spoof', 'SDE')$$,
  '%row-level security%',
  'Student 2 cannot insert company_application with Student 1 user_id'
);

SELECT throws_like(
  $$INSERT INTO public.application_skills (application_id, skill_name, category) VALUES ('11111111-0000-0000-0000-000000000001', 'Injected Skill', 'dsa')$$,
  '%row-level security%',
  'Student 2 cannot insert skill into Student 1 application'
);

SELECT throws_like(
  $$INSERT INTO public.application_roadmap_topics (module_id, roadmap_id, application_id, topic_name, learning_status, sequence_order) VALUES ('51111111-0000-0000-0000-000000000001', '41111111-0000-0000-0000-000000000001', '11111111-0000-0000-0000-000000000001', 'Injected Topic', 'new', 2)$$,
  '%row-level security%',
  'Student 2 cannot insert topic into Student 1 roadmap'
);

UPDATE public.application_roadmap_topics
SET is_completed = true
WHERE id = '61111111-0000-0000-0000-000000000001';

DELETE FROM public.company_applications
WHERE id = '11111111-0000-0000-0000-000000000001';

SELECT throws_like(
  $$SELECT * FROM public.reorder_application_rounds('11111111-0000-0000-0000-000000000001', ARRAY['21111111-0000-0000-0000-000000000001']::UUID[])$$,
  '%not found%',
  'Student 2 cannot reorder Student 1 rounds via RPC'
);

RESET ROLE;

-- Verify Student 2 update/delete had zero effect
SELECT is(
  (SELECT (SELECT count(*)::INTEGER FROM public.company_applications WHERE id = '11111111-0000-0000-0000-000000000001')
    || ':' || (SELECT is_completed::TEXT FROM public.application_roadmap_topics WHERE id = '61111111-0000-0000-0000-000000000001')),
  '1:false',
  'Student 2 UPDATE/DELETE did not modify or delete Student 1 records'
);

-- 29-30. Inactive student & Admin verification
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', 'c3333333-3333-3333-3333-333333333333', true);
SELECT set_config('request.jwt.claim.role', 'authenticated', true);
SELECT public.admin_set_user_active('b2222222-2222-2222-2222-222222222222', false);

SELECT is(
  (SELECT count(*)::INTEGER FROM public.company_applications WHERE user_id IN ('a1111111-1111-1111-1111-111111111111', 'b2222222-2222-2222-2222-222222222222')),
  2,
  'Admin can read company_applications for moderation/support'
);

RESET ROLE;

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', 'b2222222-2222-2222-2222-222222222222', true);
SELECT set_config('request.jwt.claim.role', 'authenticated', true);

SELECT throws_like(
  $$INSERT INTO public.company_applications (user_id, company_name, job_role) VALUES ('b2222222-2222-2222-2222-222222222222', 'Blocked', 'SDE')$$,
  '%row-level security%',
  'Inactive student cannot insert company_applications'
);

RESET ROLE;

-- 31-33. Duplicate company application uniqueness & case/whitespace normalization
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', 'a1111111-1111-1111-1111-111111111111', true);
SELECT set_config('request.jwt.claim.role', 'authenticated', true);

SELECT throws_ok(
  $$INSERT INTO public.company_applications (user_id, company_name, job_role, employment_type, job_location)
    VALUES ('a1111111-1111-1111-1111-111111111111', '  microsoft  ', 'software   development engineer', 'full_time', '   ')$$,
  '23505',
  NULL,
  'DB rejects normalized duplicate company application for the same student'
);

SELECT lives_ok(
  $$INSERT INTO public.company_applications (id, user_id, company_name, job_role, employment_type, job_location)
    VALUES ('11111111-0000-0000-0000-000000000003', 'a1111111-1111-1111-1111-111111111111', 'Microsoft', 'Software Development Engineer', 'full_time', 'Hyderabad')$$,
  'DB permits distinct location for same company and role'
);

RESET ROLE;

SELECT is(
  (SELECT count(*)::INTEGER FROM (
    SELECT
      user_id,
      lower(btrim(regexp_replace(company_name, '\s+', ' ', 'g'))),
      lower(btrim(regexp_replace(job_role, '\s+', ' ', 'g'))),
      COALESCE(employment_type, ''),
      COALESCE(lower(btrim(regexp_replace(job_location, '\s+', ' ', 'g'))), '')
    FROM public.company_applications
    GROUP BY 1, 2, 3, 4, 5
    HAVING count(*) > 1
  ) d),
  0,
  'No duplicate company application identity groups exist in database'
);

SELECT * FROM finish();
ROLLBACK;
