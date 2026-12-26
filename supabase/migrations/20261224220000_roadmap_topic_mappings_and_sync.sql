-- Dynamic Roadmap Topic Mapping & Cross-Module Progress Sync Schema
-- Additive forward-only migration preserving all existing data, triggers, and RLS policies.

BEGIN;

-- 1. Extend public.application_roadmap_topics with category_group, difficulty, linked module & roadmap_item FK
ALTER TABLE public.application_roadmap_topics
  ADD COLUMN IF NOT EXISTS category_group TEXT NOT NULL DEFAULT 'Company-Specific Preparation',
  ADD COLUMN IF NOT EXISTS difficulty TEXT NOT NULL DEFAULT 'medium',
  ADD COLUMN IF NOT EXISTS linked_module TEXT,
  ADD COLUMN IF NOT EXISTS linked_roadmap_item_id UUID REFERENCES public.roadmap_items (id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS linked_topic_slug TEXT;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_app_roadmap_topics_difficulty'
  ) THEN
    ALTER TABLE public.application_roadmap_topics
      ADD CONSTRAINT chk_app_roadmap_topics_difficulty CHECK (
        difficulty IN ('easy', 'medium', 'hard')
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_app_roadmap_topics_linked_module'
  ) THEN
    ALTER TABLE public.application_roadmap_topics
      ADD CONSTRAINT chk_app_roadmap_topics_linked_module CHECK (
        linked_module IS NULL OR linked_module IN ('technical', 'aptitude', 'coding', 'company', 'interview')
      );
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_app_roadmap_topics_linked_item
  ON public.application_roadmap_topics (linked_roadmap_item_id)
  WHERE linked_roadmap_item_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_app_roadmap_topics_category_group
  ON public.application_roadmap_topics (application_id, category_group);

GRANT UPDATE (
  category_group,
  difficulty,
  linked_module,
  linked_roadmap_item_id,
  linked_topic_slug
) ON TABLE public.application_roadmap_topics TO authenticated;

-- 2. Stable mapping catalog connecting canonical skills / roadmap topic keywords to PlacementPilot roadmap_items
CREATE TABLE IF NOT EXISTS public.roadmap_topic_mappings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  canonical_skill_id UUID REFERENCES public.canonical_skills (id) ON DELETE CASCADE,
  keyword_pattern TEXT NOT NULL CHECK (char_length(btrim(keyword_pattern)) BETWEEN 1 AND 120),
  linked_module TEXT NOT NULL CHECK (linked_module IN ('technical', 'aptitude', 'coding', 'interview')),
  roadmap_item_id UUID NOT NULL REFERENCES public.roadmap_items (id) ON DELETE CASCADE,
  category_group TEXT NOT NULL CHECK (char_length(btrim(category_group)) BETWEEN 1 AND 120),
  difficulty TEXT NOT NULL DEFAULT 'medium' CHECK (difficulty IN ('easy', 'medium', 'hard')),
  priority_order INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_roadmap_topic_mappings_unique UNIQUE (linked_module, roadmap_item_id, keyword_pattern)
);

CREATE INDEX IF NOT EXISTS idx_roadmap_topic_mappings_skill
  ON public.roadmap_topic_mappings (canonical_skill_id)
  WHERE canonical_skill_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_roadmap_topic_mappings_item
  ON public.roadmap_topic_mappings (roadmap_item_id);

DROP TRIGGER IF EXISTS trg_roadmap_topic_mappings_set_updated_at ON public.roadmap_topic_mappings;
CREATE TRIGGER trg_roadmap_topic_mappings_set_updated_at
BEFORE UPDATE ON public.roadmap_topic_mappings
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.roadmap_topic_mappings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS roadmap_topic_mappings_select_authenticated ON public.roadmap_topic_mappings;
CREATE POLICY roadmap_topic_mappings_select_authenticated
ON public.roadmap_topic_mappings
FOR SELECT
TO authenticated
USING (true);

DROP POLICY IF EXISTS roadmap_topic_mappings_admin_write ON public.roadmap_topic_mappings;
CREATE POLICY roadmap_topic_mappings_admin_write
ON public.roadmap_topic_mappings
FOR ALL
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

REVOKE ALL ON TABLE public.roadmap_topic_mappings FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.roadmap_topic_mappings TO authenticated;
GRANT ALL ON TABLE public.roadmap_topic_mappings TO service_role;

-- 3. Idempotent seed of stable Technical Preparation & Aptitude Practice mappings
WITH mapping_seed (skill_slug, keyword_pattern, linked_module, item_slug, category_group, difficulty, priority_order) AS (
  VALUES
    -- Programming Fundamentals
    ('programming-fundamentals', 'variables and data types', 'technical', 'variables-and-data-types', 'Programming Languages', 'easy', 1),
    ('programming-fundamentals', 'operators', 'technical', 'operators', 'Programming Languages', 'easy', 2),
    ('programming-fundamentals', 'control statements', 'technical', 'control-statements', 'Programming Languages', 'easy', 3),
    ('programming-fundamentals', 'functions', 'technical', 'functions', 'Programming Languages', 'easy', 4),
    ('recursion', 'recursion', 'technical', 'recursion', 'Data Structures and Algorithms', 'medium', 1),
    ('c-cpp', 'c++', 'technical', 'variables-and-data-types', 'Programming Languages', 'medium', 1),
    ('java', 'java', 'technical', 'classes-and-objects', 'Programming Languages', 'medium', 1),
    ('python', 'python', 'technical', 'functions', 'Programming Languages', 'easy', 1),

    -- Object-Oriented Programming
    ('oop', 'oop', 'technical', 'classes-and-objects', 'Object-Oriented Programming', 'easy', 1),
    ('oop', 'classes and objects', 'technical', 'classes-and-objects', 'Object-Oriented Programming', 'easy', 2),
    ('oop', 'inheritance', 'technical', 'inheritance', 'Object-Oriented Programming', 'medium', 3),
    ('oop', 'polymorphism', 'technical', 'polymorphism', 'Object-Oriented Programming', 'medium', 4),
    ('oop', 'encapsulation', 'technical', 'encapsulation', 'Object-Oriented Programming', 'easy', 5),
    ('oop', 'abstraction', 'technical', 'abstraction', 'Object-Oriented Programming', 'medium', 6),

    -- Data Structures and Algorithms
    ('arrays', 'arrays', 'technical', 'arrays', 'Data Structures and Algorithms', 'easy', 1),
    ('strings', 'strings', 'technical', 'strings', 'Data Structures and Algorithms', 'easy', 2),
    ('linked-lists', 'linked lists', 'technical', 'linked-lists', 'Data Structures and Algorithms', 'medium', 3),
    ('stacks-queues', 'stacks and queues', 'technical', 'stacks-and-queues', 'Data Structures and Algorithms', 'medium', 4),
    ('trees', 'binary trees', 'technical', 'trees', 'Data Structures and Algorithms', 'medium', 5),
    ('trees', 'trees', 'technical', 'trees', 'Data Structures and Algorithms', 'medium', 6),
    ('graphs', 'graphs', 'technical', 'graphs', 'Data Structures and Algorithms', 'hard', 7),
    ('sorting-searching', 'sorting', 'technical', 'sorting', 'Data Structures and Algorithms', 'medium', 8),
    ('sorting-searching', 'searching', 'technical', 'searching', 'Data Structures and Algorithms', 'medium', 9),
    ('dynamic-programming', 'dynamic programming', 'technical', 'dynamic-programming', 'Data Structures and Algorithms', 'hard', 10),
    ('dsa', 'data structures and algorithms', 'technical', 'arrays', 'Data Structures and Algorithms', 'medium', 11),

    -- DBMS and SQL
    ('dbms', 'dbms fundamentals', 'technical', 'dbms-fundamentals', 'DBMS and SQL', 'easy', 1),
    ('dbms', 'database normalization', 'technical', 'normalization', 'DBMS and SQL', 'medium', 2),
    ('dbms', 'normalization', 'technical', 'normalization', 'DBMS and SQL', 'medium', 3),
    ('dbms', 'keys', 'technical', 'keys', 'DBMS and SQL', 'easy', 4),
    ('sql', 'sql joins', 'technical', 'joins', 'DBMS and SQL', 'medium', 1),
    ('sql', 'sql', 'technical', 'joins', 'DBMS and SQL', 'medium', 2),
    ('dbms', 'transactions', 'technical', 'transactions', 'DBMS and SQL', 'medium', 5),
    ('dbms', 'indexing', 'technical', 'indexing', 'DBMS and SQL', 'hard', 6),

    -- Operating Systems
    ('operating-systems', 'operating systems', 'technical', 'processes-and-threads', 'Operating Systems', 'medium', 1),
    ('operating-systems', 'processes and threads', 'technical', 'processes-and-threads', 'Operating Systems', 'medium', 2),
    ('operating-systems', 'process scheduling', 'technical', 'cpu-scheduling', 'Operating Systems', 'medium', 3),
    ('operating-systems', 'cpu scheduling', 'technical', 'cpu-scheduling', 'Operating Systems', 'medium', 4),
    ('operating-systems', 'deadlocks', 'technical', 'deadlocks', 'Operating Systems', 'medium', 5),
    ('operating-systems', 'memory management', 'technical', 'memory-management', 'Operating Systems', 'hard', 6),
    ('operating-systems', 'synchronization', 'technical', 'synchronization', 'Operating Systems', 'hard', 7),

    -- Computer Networks
    ('computer-networks', 'osi model', 'technical', 'osi-model', 'Computer Networks', 'easy', 1),
    ('computer-networks', 'tcp/ip', 'technical', 'tcp-ip', 'Computer Networks', 'medium', 2),
    ('computer-networks', 'http and https', 'technical', 'http-and-https', 'Computer Networks', 'easy', 3),
    ('computer-networks', 'dns', 'technical', 'dns', 'Computer Networks', 'easy', 4),
    ('computer-networks', 'computer networks', 'technical', 'tcp-ip', 'Computer Networks', 'medium', 5),

    -- Aptitude and Logical Reasoning
    ('quantitative-aptitude', 'quantitative aptitude', 'aptitude', 'number-system', 'Aptitude and Logical Reasoning', 'medium', 1),
    ('quantitative-aptitude', 'number system', 'aptitude', 'number-system', 'Aptitude and Logical Reasoning', 'easy', 2),
    ('quantitative-aptitude', 'simplification', 'aptitude', 'simplification', 'Aptitude and Logical Reasoning', 'easy', 3),
    ('quantitative-aptitude', 'hcf and lcm', 'aptitude', 'hcf-and-lcm', 'Aptitude and Logical Reasoning', 'easy', 4),
    ('quantitative-aptitude', 'percentages', 'aptitude', 'percentages', 'Aptitude and Logical Reasoning', 'easy', 5),
    ('quantitative-aptitude', 'ratio and proportion', 'aptitude', 'ratio-and-proportion', 'Aptitude and Logical Reasoning', 'easy', 6),
    ('quantitative-aptitude', 'average', 'aptitude', 'average', 'Aptitude and Logical Reasoning', 'easy', 7),
    ('quantitative-aptitude', 'profit and loss', 'aptitude', 'profit-and-loss', 'Aptitude and Logical Reasoning', 'medium', 8),
    ('quantitative-aptitude', 'simple and compound interest', 'aptitude', 'simple-and-compound-interest', 'Aptitude and Logical Reasoning', 'medium', 9),
    ('quantitative-aptitude', 'time and work', 'aptitude', 'time-and-work', 'Aptitude and Logical Reasoning', 'medium', 10),
    ('quantitative-aptitude', 'time, speed and distance', 'aptitude', 'time-speed-and-distance', 'Aptitude and Logical Reasoning', 'medium', 11),
    ('logical-reasoning', 'logical reasoning', 'aptitude', 'number-series', 'Aptitude and Logical Reasoning', 'medium', 1),
    ('logical-reasoning', 'number series', 'aptitude', 'number-series', 'Aptitude and Logical Reasoning', 'easy', 2),
    ('logical-reasoning', 'alphabet series', 'aptitude', 'alphabet-series', 'Aptitude and Logical Reasoning', 'easy', 3),
    ('logical-reasoning', 'coding and decoding', 'aptitude', 'coding-and-decoding', 'Aptitude and Logical Reasoning', 'easy', 4),
    ('logical-reasoning', 'blood relations', 'aptitude', 'blood-relations', 'Aptitude and Logical Reasoning', 'easy', 5),
    ('logical-reasoning', 'direction sense', 'aptitude', 'direction-sense', 'Aptitude and Logical Reasoning', 'easy', 6),
    ('logical-reasoning', 'seating arrangement', 'aptitude', 'seating-arrangement', 'Aptitude and Logical Reasoning', 'medium', 7),
    ('logical-reasoning', 'syllogisms', 'aptitude', 'syllogisms', 'Aptitude and Logical Reasoning', 'medium', 8),

    -- Verbal Ability
    ('verbal-ability', 'verbal ability', 'aptitude', 'reading-comprehension', 'Verbal Ability', 'medium', 1),
    ('verbal-ability', 'reading comprehension', 'aptitude', 'reading-comprehension', 'Verbal Ability', 'medium', 2),
    ('verbal-ability', 'synonyms and antonyms', 'aptitude', 'synonyms-and-antonyms', 'Verbal Ability', 'easy', 3),
    ('verbal-ability', 'sentence correction', 'aptitude', 'sentence-correction', 'Verbal Ability', 'medium', 4),
    ('verbal-ability', 'error spotting', 'aptitude', 'error-spotting', 'Verbal Ability', 'medium', 5),
    ('verbal-ability', 'para jumbles', 'aptitude', 'para-jumbles', 'Verbal Ability', 'medium', 6)
)
INSERT INTO public.roadmap_topic_mappings (
  canonical_skill_id,
  keyword_pattern,
  linked_module,
  roadmap_item_id,
  category_group,
  difficulty,
  priority_order
)
SELECT
  cs.id,
  ms.keyword_pattern,
  ms.linked_module,
  ri.id,
  ms.category_group,
  ms.difficulty,
  ms.priority_order
FROM mapping_seed ms
JOIN public.roadmap_items ri
  ON ri.slug = ms.item_slug
 AND ri.domain = ms.linked_module
LEFT JOIN public.canonical_skills cs
  ON cs.slug = ms.skill_slug
ON CONFLICT ON CONSTRAINT uq_roadmap_topic_mappings_unique DO UPDATE SET
  canonical_skill_id = COALESCE(EXCLUDED.canonical_skill_id, public.roadmap_topic_mappings.canonical_skill_id),
  category_group = EXCLUDED.category_group,
  difficulty = EXCLUDED.difficulty,
  priority_order = EXCLUDED.priority_order,
  updated_at = now();

-- 4. Safe idempotent backfill of existing application_roadmap_topics
UPDATE public.application_roadmap_topics art
SET
  linked_module = sub.linked_module,
  linked_roadmap_item_id = sub.roadmap_item_id,
  linked_topic_slug = sub.item_slug,
  category_group = sub.category_group,
  difficulty = sub.difficulty
FROM (
  SELECT DISTINCT ON (t.id)
    t.id AS topic_id,
    m.linked_module,
    m.roadmap_item_id,
    ri.slug AS item_slug,
    m.category_group,
    m.difficulty
  FROM public.application_roadmap_topics t
  JOIN public.roadmap_topic_mappings m
    ON (
      lower(regexp_replace(t.topic_name, '\s*—\s*applied practice$', '', 'i')) = m.keyword_pattern
      OR (t.canonical_skill_id IS NOT NULL AND t.canonical_skill_id = m.canonical_skill_id)
    )
  JOIN public.roadmap_items ri ON ri.id = m.roadmap_item_id
  ORDER BY
    t.id,
    (lower(regexp_replace(t.topic_name, '\s*—\s*applied practice$', '', 'i')) = m.keyword_pattern) DESC,
    m.priority_order ASC
) sub
WHERE art.id = sub.topic_id
  AND art.linked_roadmap_item_id IS NULL;

COMMIT;
