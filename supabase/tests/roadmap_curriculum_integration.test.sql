-- Stage 1: Roadmap Curriculum, Topic-Question Linkage & Cross-Company Shared Progress RLS Tests
BEGIN;

SELECT plan(19);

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
    'd1111111-1111-1111-1111-111111111111',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'curriculum.student1@example.edu',
    'not-a-real-hash',
    now(),
    '{"full_name": "Curriculum Student One"}'::jsonb,
    now(),
    now()
  ),
  (
    'd2222222-2222-2222-2222-222222222222',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'curriculum.student2@example.edu',
    'not-a-real-hash',
    now(),
    '{"full_name": "Curriculum Student Two"}'::jsonb,
    now(),
    now()
  );

-- 1-3. Verify seeded Aptitude & Technical roadmaps and ordered topics
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', 'd1111111-1111-1111-1111-111111111111', true);
SELECT set_config('request.jwt.claim.role', 'authenticated', true);

SELECT ok(
  (SELECT count(*)::INTEGER FROM public.roadmap_items ri JOIN public.roadmaps r ON r.id = ri.roadmap_id WHERE r.slug = 'aptitude-preparation-roadmap') >= 22,
  'Aptitude preparation roadmap contains ordered sequence of topics'
);

SELECT ok(
  (SELECT count(*)::INTEGER FROM public.roadmap_items ri JOIN public.roadmaps r ON r.id = ri.roadmap_id WHERE r.slug = 'technical-preparation-roadmap') >= 35,
  'Technical preparation roadmap contains ordered sequence of topics'
);

SELECT ok(
  (SELECT count(q.id)::INTEGER FROM public.questions q WHERE q.roadmap_item_id IS NOT NULL AND q.is_published = true) >= 30,
  'Published practice questions are linked to roadmap topics via roadmap_item_id'
);

-- 4. Student completes a shared topic once (e.g., OOP Polymorphism)
INSERT INTO public.student_roadmap_progress (user_id, roadmap_id, roadmap_item_id, status)
SELECT
  'd1111111-1111-1111-1111-111111111111',
  r.id,
  ri.id,
  'completed'
FROM public.roadmap_items ri
JOIN public.roadmaps r ON r.id = ri.roadmap_id
WHERE r.slug = 'technical-preparation-roadmap'
  AND ri.slug = 'polymorphism';

SELECT ok(
  (SELECT completed_at IS NOT NULL
   FROM public.student_roadmap_progress srp
   JOIN public.roadmap_items ri ON ri.id = srp.roadmap_item_id
   WHERE srp.user_id = 'd1111111-1111-1111-1111-111111111111'
     AND ri.slug = 'polymorphism'),
  'Student topic completion is persisted with completed_at timestamp'
);

-- 5. Student creates two company applications referencing shared OOP canonical skill
INSERT INTO public.company_applications (id, user_id, company_name, job_role)
VALUES
  ('e1111111-0000-0000-0000-000000000001', 'd1111111-1111-1111-1111-111111111111', 'Infosys', 'Software Engineer'),
  ('e1111111-0000-0000-0000-000000000002', 'd1111111-1111-1111-1111-111111111111', 'TCS', 'Systems Engineer');

INSERT INTO public.application_skills (application_id, canonical_skill_id, skill_name, category)
SELECT app_id, cs.id, 'Object-Oriented Programming', 'cs_fundamentals'
FROM (VALUES
  ('e1111111-0000-0000-0000-000000000001'::uuid),
  ('e1111111-0000-0000-0000-000000000002'::uuid)
) AS apps(app_id)
CROSS JOIN public.canonical_skills cs
WHERE cs.slug = 'oop';

-- Both applications can resolve the shared completed topic via canonical_skill_id without duplicating progress rows
SELECT is(
  (SELECT count(DISTINCT s.application_id)::INTEGER
   FROM public.application_skills s
   JOIN public.roadmap_items ri ON ri.canonical_skill_id = s.canonical_skill_id
   JOIN public.student_roadmap_progress srp
     ON srp.roadmap_item_id = ri.id
    AND srp.user_id = 'd1111111-1111-1111-1111-111111111111'
   WHERE s.application_id IN ('e1111111-0000-0000-0000-000000000001', 'e1111111-0000-0000-0000-000000000002')
     AND srp.status = 'completed'),
  2,
  'Single completed shared topic reflects consistently across multiple company applications'
);

-- 6. Student submits an aptitude MCQ linked to a topic via verified RPC
SELECT is(
  (SELECT is_correct
   FROM public.submit_aptitude_answer(
     (SELECT id FROM public.questions WHERE slug = 'apt-percentages-successive'),
     'b',
     12
   )),
  true,
  'Student can submit linked aptitude MCQ via submit_aptitude_answer RPC'
);

-- 7-8. Answer keys and interview reference answers remain hidden from direct student SELECT
SELECT is(
  (SELECT count(*)::INTEGER FROM public.aptitude_answer_keys),
  0,
  'Student cannot query aptitude_answer_keys directly'
);

SELECT is(
  (SELECT count(*)::INTEGER FROM public.interview_reference_answers),
  0,
  'Student cannot query interview_reference_answers directly'
);

RESET ROLE;

-- 9-11. Student 2 cannot read or modify Student 1 topic progress or company applications
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', 'd2222222-2222-2222-2222-222222222222', true);
SELECT set_config('request.jwt.claim.role', 'authenticated', true);

SELECT is(
  (SELECT count(*)::INTEGER FROM public.student_roadmap_progress WHERE user_id = 'd1111111-1111-1111-1111-111111111111'),
  0,
  'Student 2 cannot read Student 1 topic progress'
);

SELECT is(
  (SELECT count(*)::INTEGER FROM public.company_applications WHERE user_id = 'd1111111-1111-1111-1111-111111111111'),
  0,
  'Student 2 cannot read Student 1 company applications'
);

SELECT throws_like(
  $$INSERT INTO public.student_roadmap_progress (user_id, roadmap_id, roadmap_item_id, status)
    SELECT 'd1111111-1111-1111-1111-111111111111', r.id, ri.id, 'completed'
    FROM public.roadmap_items ri JOIN public.roadmaps r ON r.id = ri.roadmap_id
    WHERE r.slug = 'aptitude-preparation-roadmap' AND ri.slug = 'percentages'$$,
  '%row-level security%',
  'Student 2 cannot insert progress for Student 1'
);

RESET ROLE;

-- 12-14. Anon restrictions
SET LOCAL ROLE anon;
SELECT set_config('request.jwt.claim.sub', '', true);
SELECT set_config('request.jwt.claim.role', 'anon', true);

SELECT throws_like(
  $$SELECT count(*) FROM public.student_roadmap_progress$$,
  'permission denied%',
  'Anon cannot query student_roadmap_progress'
);

SELECT throws_like(
  $$SELECT count(*) FROM public.questions$$,
  'permission denied%',
  'Anon cannot query seeded practice questions'
);

SELECT throws_like(
  $$SELECT count(*) FROM public.company_applications$$,
  'permission denied%',
  'Anon cannot query company_applications'
);

SELECT throws_like(
  $$SELECT count(*) FROM public.topic_resources$$,
  'permission denied%',
  'Anon cannot query topic_resources'
);

SELECT throws_like(
  $$SELECT count(*) FROM public.student_resource_progress$$,
  'permission denied%',
  'Anon cannot query student_resource_progress'
);

RESET ROLE;

-- 17-19. Verify all 35 technical topics have >= 4 curated resources and strict per-user RLS on student_resource_progress
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', 'd1111111-1111-1111-1111-111111111111', true);
SELECT set_config('request.jwt.claim.role', 'authenticated', true);

SELECT is(
  (SELECT count(*)::INTEGER
   FROM public.roadmap_items ri
   JOIN public.roadmaps r ON r.id = ri.roadmap_id
   WHERE r.slug = 'technical-preparation-roadmap'
     AND (SELECT count(*) FROM public.topic_resources tr WHERE tr.topic_id = ri.id) < 4),
  0,
  'Every technical preparation topic has at least 4 curated external resources seeded'
);

INSERT INTO public.student_resource_progress (user_id, resource_id, topic_id, is_completed, is_bookmarked, opened_at)
SELECT
  'd1111111-1111-1111-1111-111111111111',
  tr.id,
  tr.topic_id,
  true,
  true,
  now()
FROM public.topic_resources tr
LIMIT 1;

SELECT is(
  (SELECT count(*)::INTEGER
   FROM public.student_resource_progress
   WHERE user_id = 'd1111111-1111-1111-1111-111111111111'
     AND completed_at IS NOT NULL),
  1,
  'Student 1 resource completion persists with completed_at trigger'
);

RESET ROLE;

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', 'd2222222-2222-2222-2222-222222222222', true);
SELECT set_config('request.jwt.claim.role', 'authenticated', true);

SELECT is(
  (SELECT count(*)::INTEGER FROM public.student_resource_progress WHERE user_id = 'd1111111-1111-1111-1111-111111111111'),
  0,
  'Student 2 cannot read Student 1 resource progress'
);

RESET ROLE;

SELECT * FROM finish();
ROLLBACK;
