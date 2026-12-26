-- Roadmap Topic Mappings, Backfill & Cross-Module Synchronization RLS Tests
BEGIN;

SELECT plan(8);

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
VALUES (
  'f1111111-1111-1111-1111-111111111111',
  '00000000-0000-0000-0000-000000000000',
  'authenticated',
  'authenticated',
  'roadmap.sync.student@example.edu',
  'not-a-real-hash',
  now(),
  '{"full_name": "Roadmap Sync Student"}'::jsonb,
  now(),
  now()
);

-- 1-2. Verify seeded roadmap_topic_mappings cover both technical and aptitude domains
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', 'f1111111-1111-1111-1111-111111111111', true);
SELECT set_config('request.jwt.claim.role', 'authenticated', true);

SELECT ok(
  (SELECT count(*)::INTEGER FROM public.roadmap_topic_mappings WHERE linked_module = 'technical') >= 35,
  'roadmap_topic_mappings seeds technical topic links'
);

SELECT ok(
  (SELECT count(*)::INTEGER FROM public.roadmap_topic_mappings WHERE linked_module = 'aptitude') >= 20,
  'roadmap_topic_mappings seeds aptitude topic links'
);

-- 3. Authenticated student cannot write to roadmap_topic_mappings (admin-only)
SELECT throws_like(
  $$INSERT INTO public.roadmap_topic_mappings (keyword_pattern, linked_module, roadmap_item_id, category_group)
    VALUES ('unauthorized', 'technical', 'b1000000-0000-4000-8000-000000000011', 'Data Structures and Algorithms')$$,
  '%permission denied%',
  'Student cannot insert into roadmap_topic_mappings'
);

-- 4. Anon cannot read roadmap_topic_mappings
SET LOCAL ROLE anon;
SELECT throws_like(
  $$SELECT count(*) FROM public.roadmap_topic_mappings$$,
  'permission denied%',
  'Anon cannot query roadmap_topic_mappings'
);

-- 5-8. Student creates company application roadmap topic with linked_roadmap_item_id and trigger syncs completion atomically
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', 'f1111111-1111-1111-1111-111111111111', true);

INSERT INTO public.company_applications (id, user_id, company_name, job_role)
VALUES ('f2222222-2222-2222-2222-222222222222', 'f1111111-1111-1111-1111-111111111111', 'Infosys', 'SDE');

INSERT INTO public.application_roadmaps (id, application_id, user_id, generation_version, status)
VALUES ('f3333333-3333-3333-3333-333333333333', 'f2222222-2222-2222-2222-222222222222', 'f1111111-1111-1111-1111-111111111111', 1, 'active');

INSERT INTO public.application_roadmap_modules (id, roadmap_id, phase_key, title, sequence_order)
VALUES ('f4444444-4444-4444-4444-444444444444', 'f3333333-3333-3333-3333-333333333333', 'skill_gap_learning', 'Core Skills', 1);

INSERT INTO public.application_roadmap_topics (
  id, module_id, roadmap_id, application_id, topic_name, learning_status, category_group, difficulty, linked_module, linked_roadmap_item_id, linked_topic_slug, sequence_order
)
VALUES (
  'f5555555-5555-5555-5555-555555555555',
  'f4444444-4444-4444-4444-444444444444',
  'f3333333-3333-3333-3333-333333333333',
  'f2222222-2222-2222-2222-222222222222',
  'Arrays',
  'new',
  'Data Structures and Algorithms',
  'easy',
  'technical',
  'b1000000-0000-4000-8000-000000000011',
  'arrays',
  1
);

SELECT is(
  (SELECT linked_module || ':' || linked_topic_slug || ':' || category_group || ':' || difficulty FROM public.application_roadmap_topics WHERE id = 'f5555555-5555-5555-5555-555555555555'),
  'technical:arrays:Data Structures and Algorithms:easy',
  'Student can create application_roadmap_topics with stable module/item/category metadata'
);

UPDATE public.application_roadmap_topics
SET completion_status = 'completed'
WHERE id = 'f5555555-5555-5555-5555-555555555555';

SELECT ok(
  (SELECT is_completed = true AND completed_at IS NOT NULL FROM public.application_roadmap_topics WHERE id = 'f5555555-5555-5555-5555-555555555555'),
  'Marking roadmap topic completed sets is_completed and completed_at atomically'
);

UPDATE public.application_roadmap_topics
SET is_completed = false, completion_status = 'pending'
WHERE id = 'f5555555-5555-5555-5555-555555555555';

SELECT ok(
  (SELECT is_completed = false AND completed_at IS NULL FROM public.application_roadmap_topics WHERE id = 'f5555555-5555-5555-5555-555555555555'),
  'Reopening roadmap topic clears is_completed and completed_at atomically'
);

SELECT throws_like(
  $$UPDATE public.application_roadmap_topics SET linked_module = 'invalid_mod' WHERE id = 'f5555555-5555-5555-5555-555555555555'$$,
  '%chk_app_roadmap_topics_linked_module%',
  'CHECK constraint rejects invalid linked_module values'
);

SELECT * FROM finish();
ROLLBACK;
