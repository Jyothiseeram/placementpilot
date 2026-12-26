-- Company Applications, Skill Gap Analysis, Personalized Roadmaps & Global Skill Sync Schema
-- Builds incrementally on existing PlacementPilot migrations (profiles, student_preferences,
-- roadmaps, roadmap_items, student_roadmap_progress, questions, practice_attempts, bookmarks).
-- Preserves all existing RLS policies, triggers, and column-level grants.

-- 1. Canonical skills taxonomy (shared reference table across modules)
CREATE TABLE public.canonical_skills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  name TEXT NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 120),
  category TEXT NOT NULL CHECK (
    category IN (
      'programming_languages',
      'dsa',
      'cs_fundamentals',
      'frontend',
      'backend',
      'databases',
      'cloud_devops',
      'system_design',
      'dev_tools',
      'communication_soft_skills'
    )
  ),
  aliases TEXT[] NOT NULL DEFAULT '{}',
  default_domain TEXT CHECK (
    default_domain IS NULL
    OR default_domain IN ('coding', 'aptitude', 'technical', 'hr', 'system-design')
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_canonical_skills_category ON public.canonical_skills (category);

CREATE TRIGGER trg_canonical_skills_set_updated_at
BEFORE UPDATE ON public.canonical_skills
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.canonical_skills ENABLE ROW LEVEL SECURITY;

CREATE POLICY canonical_skills_select_authenticated
ON public.canonical_skills
FOR SELECT
TO authenticated
USING (public.assert_active_user());

CREATE POLICY canonical_skills_insert_admin
ON public.canonical_skills
FOR INSERT
TO authenticated
WITH CHECK (public.is_admin());

CREATE POLICY canonical_skills_update_admin
ON public.canonical_skills
FOR UPDATE
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

CREATE POLICY canonical_skills_delete_admin
ON public.canonical_skills
FOR DELETE
TO authenticated
USING (public.is_admin());

REVOKE ALL ON TABLE public.canonical_skills FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.canonical_skills TO authenticated;
GRANT ALL ON TABLE public.canonical_skills TO service_role;

-- Seed canonical PlacementPilot skills idempotently
INSERT INTO public.canonical_skills (slug, name, category, aliases, default_domain)
VALUES
  ('python', 'Python', 'programming_languages', ARRAY['py', 'python3'], 'coding'),
  ('java', 'Java', 'programming_languages', ARRAY['core java', 'java 8', 'java 17'], 'coding'),
  ('cpp', 'C++', 'programming_languages', ARRAY['c++', 'cpp', 'stl'], 'coding'),
  ('javascript', 'JavaScript', 'programming_languages', ARRAY['js', 'es6', 'ecmascript'], 'coding'),
  ('typescript', 'TypeScript', 'programming_languages', ARRAY['ts'], 'coding'),
  ('sql', 'SQL', 'databases', ARRAY['structured query language', 'mysql', 'postgresql', 'postgres', 'tsql', 'plsql'], 'technical'),
  ('arrays', 'Arrays', 'dsa', ARRAY['array', 'arrays and hashing', 'hashing', 'two pointers', 'sliding window'], 'coding'),
  ('strings', 'Strings', 'dsa', ARRAY['string', 'string manipulation', 'pattern matching'], 'coding'),
  ('linked-lists', 'Linked Lists', 'dsa', ARRAY['linked list', 'singly linked list', 'doubly linked list'], 'coding'),
  ('stacks-queues', 'Stacks and Queues', 'dsa', ARRAY['stack', 'queue', 'monotonic stack', 'deque'], 'coding'),
  ('trees', 'Trees', 'dsa', ARRAY['tree', 'binary tree', 'binary search tree', 'bst', 'trie', 'heaps'], 'coding'),
  ('graphs', 'Graphs', 'dsa', ARRAY['graph', 'bfs', 'dfs', 'shortest path', 'topological sort'], 'coding'),
  ('dynamic-programming', 'Dynamic Programming', 'dsa', ARRAY['dp', 'memoization', 'tabulation', 'knapsack'], 'coding'),
  ('dsa', 'Data Structures and Algorithms', 'dsa', ARRAY['data structures', 'algorithms', 'problem solving', 'dsa'], 'coding'),
  ('oop', 'Object-Oriented Programming', 'cs_fundamentals', ARRAY['object oriented programming', 'oops', 'solid', 'design patterns'], 'technical'),
  ('dbms', 'Database Management Systems', 'databases', ARRAY['database management', 'dbms', 'normalization', 'acid', 'transactions', 'indexing'], 'technical'),
  ('operating-systems', 'Operating Systems', 'cs_fundamentals', ARRAY['os', 'operating system', 'processes', 'threads', 'concurrency', 'deadlock', 'memory management'], 'technical'),
  ('computer-networks', 'Computer Networks', 'cs_fundamentals', ARRAY['networking', 'cn', 'tcp/ip', 'http', 'dns', 'osi model'], 'technical'),
  ('react', 'React', 'frontend', ARRAY['reactjs', 'react.js', 'hooks', 'jsx'], 'technical'),
  ('html-css', 'HTML & CSS', 'frontend', ARRAY['html', 'css', 'html5', 'css3', 'responsive design', 'accessibility'], 'technical'),
  ('nodejs', 'Node.js', 'backend', ARRAY['node', 'node.js', 'expressjs', 'express.js', 'express'], 'technical'),
  ('rest-apis', 'REST APIs', 'backend', ARRAY['rest', 'restful', 'rest api', 'api design', 'http apis', 'graphql'], 'technical'),
  ('authentication-security', 'Authentication & Security', 'backend', ARRAY['auth', 'oauth', 'jwt', 'rbac', 'web security', 'owasp'], 'technical'),
  ('mongodb', 'MongoDB', 'databases', ARRAY['nosql', 'mongo', 'document database'], 'technical'),
  ('redis-caching', 'Caching & Redis', 'databases', ARRAY['redis', 'caching', 'memcached'], 'system-design'),
  ('docker', 'Docker', 'cloud_devops', ARRAY['containers', 'containerization', 'dockerfile'], 'technical'),
  ('kubernetes', 'Kubernetes', 'cloud_devops', ARRAY['k8s', 'container orchestration'], 'system-design'),
  ('aws-cloud', 'Cloud & AWS', 'cloud_devops', ARRAY['aws', 'azure', 'gcp', 'cloud computing', 'serverless'], 'system-design'),
  ('ci-cd', 'CI/CD', 'cloud_devops', ARRAY['github actions', 'jenkins', 'deployment pipelines'], 'technical'),
  ('system-design', 'System Design', 'system_design', ARRAY['distributed systems', 'scalability', 'load balancing', 'microservices', 'architecture'], 'system-design'),
  ('git-github', 'Git & Version Control', 'dev_tools', ARRAY['git', 'github', 'gitlab', 'version control'], 'technical'),
  ('testing-qa', 'Testing & Debugging', 'dev_tools', ARRAY['unit testing', 'jest', 'vitest', 'integration testing', 'debugging'], 'technical'),
  ('aptitude-reasoning', 'Aptitude & Logical Reasoning', 'communication_soft_skills', ARRAY['aptitude', 'quantitative aptitude', 'logical reasoning', 'analytical reasoning'], 'aptitude'),
  ('communication', 'Communication & Behavioral', 'communication_soft_skills', ARRAY['communication skills', 'behavioral', 'star method', 'collaboration', 'teamwork', 'leadership'], 'hr')
ON CONFLICT (slug) DO NOTHING;

-- 2. Global student skill progress (centralized cross-application skill state)
CREATE TABLE public.student_skill_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  canonical_skill_id UUID NOT NULL REFERENCES public.canonical_skills (id) ON DELETE CASCADE,
  global_status TEXT NOT NULL DEFAULT 'not_started' CHECK (
    global_status IN ('not_started', 'in_progress', 'covered', 'needs_revision')
  ),
  evidence_score SMALLINT CHECK (
    evidence_score IS NULL OR evidence_score BETWEEN 0 AND 100
  ),
  evidence_summary JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (
    jsonb_typeof(evidence_summary) = 'object'
  ),
  last_synced_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_student_skill_progress_user_skill UNIQUE (user_id, canonical_skill_id)
);

CREATE INDEX idx_student_skill_progress_user
  ON public.student_skill_progress (user_id, global_status);

CREATE TRIGGER trg_student_skill_progress_set_updated_at
BEFORE UPDATE ON public.student_skill_progress
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.student_skill_progress ENABLE ROW LEVEL SECURITY;

CREATE POLICY student_skill_progress_select_own
ON public.student_skill_progress
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY student_skill_progress_select_admin
ON public.student_skill_progress
FOR SELECT
TO authenticated
USING (public.is_admin());

CREATE POLICY student_skill_progress_insert_own
ON public.student_skill_progress
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id AND public.assert_active_user());

CREATE POLICY student_skill_progress_update_own
ON public.student_skill_progress
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id AND public.assert_active_user())
WITH CHECK (auth.uid() = user_id AND public.assert_active_user());

CREATE POLICY student_skill_progress_delete_own
ON public.student_skill_progress
FOR DELETE
TO authenticated
USING (auth.uid() = user_id AND public.assert_active_user());

REVOKE ALL ON TABLE public.student_skill_progress FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, DELETE ON TABLE public.student_skill_progress TO authenticated;
GRANT UPDATE (global_status, evidence_score, evidence_summary, last_synced_at)
  ON TABLE public.student_skill_progress TO authenticated;
GRANT ALL ON TABLE public.student_skill_progress TO service_role;

-- 3. Company applications
CREATE TABLE public.company_applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  company_name TEXT NOT NULL CHECK (char_length(btrim(company_name)) BETWEEN 1 AND 150),
  company_website TEXT CHECK (
    company_website IS NULL OR company_website ~* '^https?://'
  ),
  company_logo_url TEXT CHECK (
    company_logo_url IS NULL OR company_logo_url ~* '^https?://'
  ),
  job_role TEXT NOT NULL CHECK (char_length(btrim(job_role)) BETWEEN 1 AND 150),
  job_location TEXT CHECK (
    job_location IS NULL OR char_length(btrim(job_location)) <= 150
  ),
  employment_type TEXT CHECK (
    employment_type IS NULL
    OR employment_type IN ('full_time', 'internship', 'part_time', 'contract', 'fellowship')
  ),
  job_description TEXT NOT NULL DEFAULT '',
  role_overview TEXT NOT NULL DEFAULT '',
  responsibilities JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (
    jsonb_typeof(responsibilities) = 'array'
  ),
  required_qualifications JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (
    jsonb_typeof(required_qualifications) = 'array'
  ),
  preferred_qualifications JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (
    jsonb_typeof(preferred_qualifications) = 'array'
  ),
  application_url TEXT CHECK (
    application_url IS NULL OR application_url ~* '^https?://'
  ),
  application_date DATE NOT NULL DEFAULT CURRENT_DATE,
  application_deadline DATE,
  application_status TEXT NOT NULL DEFAULT 'interested' CHECK (
    application_status IN (
      'interested',
      'applied',
      'assessment_scheduled',
      'interview_scheduled',
      'in_progress',
      'selected',
      'rejected',
      'withdrawn'
    )
  ),
  analysis_status TEXT NOT NULL DEFAULT 'not_analyzed' CHECK (
    analysis_status IN ('not_analyzed', 'analyzed', 'needs_review', 'failed')
  ),
  analysis_ambiguities JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (
    jsonb_typeof(analysis_ambiguities) = 'array'
  ),
  analysis_metadata JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (
    jsonb_typeof(analysis_metadata) = 'object'
  ),
  last_analyzed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_company_applications_user_updated
  ON public.company_applications (user_id, updated_at DESC);

CREATE INDEX idx_company_applications_user_status
  ON public.company_applications (user_id, application_status);

CREATE INDEX idx_company_applications_user_deadline
  ON public.company_applications (user_id, application_deadline)
  WHERE application_deadline IS NOT NULL;

CREATE TRIGGER trg_company_applications_set_updated_at
BEFORE UPDATE ON public.company_applications
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.company_applications ENABLE ROW LEVEL SECURITY;

CREATE POLICY company_applications_select_own
ON public.company_applications
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY company_applications_select_admin
ON public.company_applications
FOR SELECT
TO authenticated
USING (public.is_admin());

CREATE POLICY company_applications_insert_own
ON public.company_applications
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id AND public.assert_active_user());

CREATE POLICY company_applications_update_own
ON public.company_applications
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id AND public.assert_active_user())
WITH CHECK (auth.uid() = user_id AND public.assert_active_user());

CREATE POLICY company_applications_delete_own
ON public.company_applications
FOR DELETE
TO authenticated
USING (auth.uid() = user_id AND public.assert_active_user());

REVOKE ALL ON TABLE public.company_applications FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, DELETE ON TABLE public.company_applications TO authenticated;
GRANT UPDATE (
  company_name,
  company_website,
  company_logo_url,
  job_role,
  job_location,
  employment_type,
  job_description,
  role_overview,
  responsibilities,
  required_qualifications,
  preferred_qualifications,
  application_url,
  application_date,
  application_deadline,
  application_status,
  analysis_status,
  analysis_ambiguities,
  analysis_metadata,
  last_analyzed_at
) ON TABLE public.company_applications TO authenticated;
GRANT ALL ON TABLE public.company_applications TO service_role;

-- 4. Application required & preferred skills
CREATE TABLE public.application_skills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES public.company_applications (id) ON DELETE CASCADE,
  canonical_skill_id UUID REFERENCES public.canonical_skills (id) ON DELETE SET NULL,
  skill_name TEXT NOT NULL CHECK (char_length(btrim(skill_name)) BETWEEN 1 AND 120),
  category TEXT NOT NULL CHECK (
    category IN (
      'programming_languages',
      'dsa',
      'cs_fundamentals',
      'frontend',
      'backend',
      'databases',
      'cloud_devops',
      'system_design',
      'dev_tools',
      'communication_soft_skills'
    )
  ),
  requirement_type TEXT NOT NULL DEFAULT 'required' CHECK (
    requirement_type IN ('required', 'preferred')
  ),
  priority TEXT NOT NULL DEFAULT 'high' CHECK (
    priority IN ('critical', 'high', 'medium', 'low')
  ),
  description TEXT NOT NULL DEFAULT '',
  technical_competencies JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (
    jsonb_typeof(technical_competencies) = 'array'
  ),
  source TEXT NOT NULL DEFAULT 'manual' CHECK (
    source IN ('manual', 'ai_extracted', 'edited')
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_application_skills_id_app UNIQUE (id, application_id)
);

CREATE UNIQUE INDEX uq_application_skills_app_lower_name
  ON public.application_skills (application_id, lower(btrim(skill_name)));

CREATE INDEX idx_application_skills_app_category
  ON public.application_skills (application_id, category, requirement_type);

CREATE TRIGGER trg_application_skills_set_updated_at
BEFORE UPDATE ON public.application_skills
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.application_skills ENABLE ROW LEVEL SECURITY;

CREATE POLICY application_skills_select_own
ON public.application_skills
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.company_applications ca
    WHERE ca.id = application_id
      AND ca.user_id = auth.uid()
  )
);

CREATE POLICY application_skills_select_admin
ON public.application_skills
FOR SELECT
TO authenticated
USING (public.is_admin());

CREATE POLICY application_skills_insert_own
ON public.application_skills
FOR INSERT
TO authenticated
WITH CHECK (
  public.assert_active_user()
  AND EXISTS (
    SELECT 1
    FROM public.company_applications ca
    WHERE ca.id = application_id
      AND ca.user_id = auth.uid()
  )
);

CREATE POLICY application_skills_update_own
ON public.application_skills
FOR UPDATE
TO authenticated
USING (
  public.assert_active_user()
  AND EXISTS (
    SELECT 1
    FROM public.company_applications ca
    WHERE ca.id = application_id
      AND ca.user_id = auth.uid()
  )
)
WITH CHECK (
  public.assert_active_user()
  AND EXISTS (
    SELECT 1
    FROM public.company_applications ca
    WHERE ca.id = application_id
      AND ca.user_id = auth.uid()
  )
);

CREATE POLICY application_skills_delete_own
ON public.application_skills
FOR DELETE
TO authenticated
USING (
  public.assert_active_user()
  AND EXISTS (
    SELECT 1
    FROM public.company_applications ca
    WHERE ca.id = application_id
      AND ca.user_id = auth.uid()
  )
);

REVOKE ALL ON TABLE public.application_skills FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, DELETE ON TABLE public.application_skills TO authenticated;
GRANT UPDATE (
  canonical_skill_id,
  skill_name,
  category,
  requirement_type,
  priority,
  description,
  technical_competencies,
  source
) ON TABLE public.application_skills TO authenticated;
GRANT ALL ON TABLE public.application_skills TO service_role;

-- 5. Application selection rounds
CREATE TABLE public.application_rounds (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES public.company_applications (id) ON DELETE CASCADE,
  round_name TEXT NOT NULL CHECK (char_length(btrim(round_name)) BETWEEN 1 AND 140),
  round_type TEXT NOT NULL CHECK (
    round_type IN (
      'online_assessment',
      'coding_assessment',
      'technical_interview_1',
      'technical_interview_2',
      'system_design_interview',
      'managerial_interview',
      'hr_interview',
      'other'
    )
  ),
  round_order INTEGER NOT NULL CHECK (round_order >= 1),
  description TEXT NOT NULL DEFAULT '',
  topics_tested JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (
    jsonb_typeof(topics_tested) = 'array'
  ),
  expected_difficulty TEXT NOT NULL DEFAULT 'medium' CHECK (
    expected_difficulty IN ('easy', 'medium', 'hard')
  ),
  scheduled_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_application_rounds_id_app UNIQUE (id, application_id),
  CONSTRAINT uq_application_rounds_order UNIQUE (application_id, round_order) DEFERRABLE INITIALLY DEFERRED
);

CREATE INDEX idx_application_rounds_app_order
  ON public.application_rounds (application_id, round_order);

CREATE TRIGGER trg_application_rounds_set_updated_at
BEFORE UPDATE ON public.application_rounds
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.application_rounds ENABLE ROW LEVEL SECURITY;

CREATE POLICY application_rounds_select_own
ON public.application_rounds
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.company_applications ca
    WHERE ca.id = application_id
      AND ca.user_id = auth.uid()
  )
);

CREATE POLICY application_rounds_select_admin
ON public.application_rounds
FOR SELECT
TO authenticated
USING (public.is_admin());

CREATE POLICY application_rounds_insert_own
ON public.application_rounds
FOR INSERT
TO authenticated
WITH CHECK (
  public.assert_active_user()
  AND EXISTS (
    SELECT 1
    FROM public.company_applications ca
    WHERE ca.id = application_id
      AND ca.user_id = auth.uid()
  )
);

CREATE POLICY application_rounds_update_own
ON public.application_rounds
FOR UPDATE
TO authenticated
USING (
  public.assert_active_user()
  AND EXISTS (
    SELECT 1
    FROM public.company_applications ca
    WHERE ca.id = application_id
      AND ca.user_id = auth.uid()
  )
)
WITH CHECK (
  public.assert_active_user()
  AND EXISTS (
    SELECT 1
    FROM public.company_applications ca
    WHERE ca.id = application_id
      AND ca.user_id = auth.uid()
  )
);

CREATE POLICY application_rounds_delete_own
ON public.application_rounds
FOR DELETE
TO authenticated
USING (
  public.assert_active_user()
  AND EXISTS (
    SELECT 1
    FROM public.company_applications ca
    WHERE ca.id = application_id
      AND ca.user_id = auth.uid()
  )
);

REVOKE ALL ON TABLE public.application_rounds FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, DELETE ON TABLE public.application_rounds TO authenticated;
GRANT UPDATE (
  round_name,
  round_type,
  round_order,
  description,
  topics_tested,
  expected_difficulty,
  scheduled_at
) ON TABLE public.application_rounds TO authenticated;
GRANT ALL ON TABLE public.application_rounds TO service_role;

-- 6. Mapping skills to selection rounds (composite FKs enforce same application)
CREATE TABLE public.application_round_skills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES public.company_applications (id) ON DELETE CASCADE,
  round_id UUID NOT NULL,
  skill_id UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT fk_round_skills_round_matches_app
    FOREIGN KEY (round_id, application_id)
    REFERENCES public.application_rounds (id, application_id)
    ON DELETE CASCADE,
  CONSTRAINT fk_round_skills_skill_matches_app
    FOREIGN KEY (skill_id, application_id)
    REFERENCES public.application_skills (id, application_id)
    ON DELETE CASCADE,
  CONSTRAINT uq_application_round_skills UNIQUE (round_id, skill_id)
);

CREATE INDEX idx_application_round_skills_app
  ON public.application_round_skills (application_id, round_id);

ALTER TABLE public.application_round_skills ENABLE ROW LEVEL SECURITY;

CREATE POLICY application_round_skills_select_own
ON public.application_round_skills
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.company_applications ca
    WHERE ca.id = application_id
      AND ca.user_id = auth.uid()
  )
);

CREATE POLICY application_round_skills_select_admin
ON public.application_round_skills
FOR SELECT
TO authenticated
USING (public.is_admin());

CREATE POLICY application_round_skills_insert_own
ON public.application_round_skills
FOR INSERT
TO authenticated
WITH CHECK (
  public.assert_active_user()
  AND EXISTS (
    SELECT 1
    FROM public.company_applications ca
    WHERE ca.id = application_id
      AND ca.user_id = auth.uid()
  )
);

CREATE POLICY application_round_skills_delete_own
ON public.application_round_skills
FOR DELETE
TO authenticated
USING (
  public.assert_active_user()
  AND EXISTS (
    SELECT 1
    FROM public.company_applications ca
    WHERE ca.id = application_id
      AND ca.user_id = auth.uid()
  )
);

REVOKE ALL ON TABLE public.application_round_skills FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, DELETE ON TABLE public.application_round_skills TO authenticated;
GRANT ALL ON TABLE public.application_round_skills TO service_role;

-- 7. Student-specific evidence & skill gap assessment per application skill
CREATE TABLE public.application_skill_assessments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES public.company_applications (id) ON DELETE CASCADE,
  skill_id UUID NOT NULL,
  learning_status TEXT NOT NULL CHECK (
    learning_status IN ('covered', 'partially_mastered', 'needs_revision', 'new', 'unknown')
  ),
  evidence_summary TEXT NOT NULL DEFAULT '',
  evidence_source TEXT NOT NULL DEFAULT 'none',
  proficiency_score SMALLINT CHECK (
    proficiency_score IS NULL OR proficiency_score BETWEEN 0 AND 100
  ),
  identified_gap TEXT NOT NULL DEFAULT '',
  recommended_action TEXT NOT NULL DEFAULT '',
  analyzed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT fk_skill_assessments_skill_matches_app
    FOREIGN KEY (skill_id, application_id)
    REFERENCES public.application_skills (id, application_id)
    ON DELETE CASCADE,
  CONSTRAINT uq_application_skill_assessments_app_skill UNIQUE (application_id, skill_id)
);

CREATE INDEX idx_application_skill_assessments_app_status
  ON public.application_skill_assessments (application_id, learning_status);

CREATE TRIGGER trg_application_skill_assessments_set_updated_at
BEFORE UPDATE ON public.application_skill_assessments
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.application_skill_assessments ENABLE ROW LEVEL SECURITY;

CREATE POLICY application_skill_assessments_select_own
ON public.application_skill_assessments
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.company_applications ca
    WHERE ca.id = application_id
      AND ca.user_id = auth.uid()
  )
);

CREATE POLICY application_skill_assessments_select_admin
ON public.application_skill_assessments
FOR SELECT
TO authenticated
USING (public.is_admin());

CREATE POLICY application_skill_assessments_insert_own
ON public.application_skill_assessments
FOR INSERT
TO authenticated
WITH CHECK (
  public.assert_active_user()
  AND EXISTS (
    SELECT 1
    FROM public.company_applications ca
    WHERE ca.id = application_id
      AND ca.user_id = auth.uid()
  )
);

CREATE POLICY application_skill_assessments_update_own
ON public.application_skill_assessments
FOR UPDATE
TO authenticated
USING (
  public.assert_active_user()
  AND EXISTS (
    SELECT 1
    FROM public.company_applications ca
    WHERE ca.id = application_id
      AND ca.user_id = auth.uid()
  )
)
WITH CHECK (
  public.assert_active_user()
  AND EXISTS (
    SELECT 1
    FROM public.company_applications ca
    WHERE ca.id = application_id
      AND ca.user_id = auth.uid()
  )
);

CREATE POLICY application_skill_assessments_delete_own
ON public.application_skill_assessments
FOR DELETE
TO authenticated
USING (
  public.assert_active_user()
  AND EXISTS (
    SELECT 1
    FROM public.company_applications ca
    WHERE ca.id = application_id
      AND ca.user_id = auth.uid()
  )
);

REVOKE ALL ON TABLE public.application_skill_assessments FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, DELETE ON TABLE public.application_skill_assessments TO authenticated;
GRANT UPDATE (
  learning_status,
  evidence_summary,
  evidence_source,
  proficiency_score,
  identified_gap,
  recommended_action,
  analyzed_at
) ON TABLE public.application_skill_assessments TO authenticated;
GRANT ALL ON TABLE public.application_skill_assessments TO service_role;

-- 8. Independent personalized roadmap per company application
CREATE TABLE public.application_roadmaps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL UNIQUE REFERENCES public.company_applications (id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  generation_version INTEGER NOT NULL DEFAULT 1 CHECK (generation_version >= 1),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'archived')),
  summary JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(summary) = 'object'),
  generated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_application_roadmaps_id_app UNIQUE (id, application_id)
);

CREATE INDEX idx_application_roadmaps_user_updated
  ON public.application_roadmaps (user_id, updated_at DESC);

CREATE TRIGGER trg_application_roadmaps_set_updated_at
BEFORE UPDATE ON public.application_roadmaps
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.application_roadmaps ENABLE ROW LEVEL SECURITY;

CREATE POLICY application_roadmaps_select_own
ON public.application_roadmaps
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY application_roadmaps_select_admin
ON public.application_roadmaps
FOR SELECT
TO authenticated
USING (public.is_admin());

CREATE POLICY application_roadmaps_insert_own
ON public.application_roadmaps
FOR INSERT
TO authenticated
WITH CHECK (
  auth.uid() = user_id
  AND public.assert_active_user()
  AND EXISTS (
    SELECT 1
    FROM public.company_applications ca
    WHERE ca.id = application_id
      AND ca.user_id = auth.uid()
  )
);

CREATE POLICY application_roadmaps_update_own
ON public.application_roadmaps
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id AND public.assert_active_user())
WITH CHECK (
  auth.uid() = user_id
  AND public.assert_active_user()
  AND EXISTS (
    SELECT 1
    FROM public.company_applications ca
    WHERE ca.id = application_id
      AND ca.user_id = auth.uid()
  )
);

CREATE POLICY application_roadmaps_delete_own
ON public.application_roadmaps
FOR DELETE
TO authenticated
USING (auth.uid() = user_id AND public.assert_active_user());

REVOKE ALL ON TABLE public.application_roadmaps FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, DELETE ON TABLE public.application_roadmaps TO authenticated;
GRANT UPDATE (generation_version, status, summary, generated_at)
  ON TABLE public.application_roadmaps TO authenticated;
GRANT ALL ON TABLE public.application_roadmaps TO service_role;

-- 9. Roadmap modules (phases)
CREATE TABLE public.application_roadmap_modules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  roadmap_id UUID NOT NULL REFERENCES public.application_roadmaps (id) ON DELETE CASCADE,
  phase_key TEXT NOT NULL CHECK (
    phase_key IN (
      'existing_knowledge',
      'revision',
      'skill_gap_learning',
      'advanced_practice',
      'selection_round_prep',
      'final_assessment'
    )
  ),
  title TEXT NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 200),
  description TEXT NOT NULL DEFAULT '',
  sequence_order INTEGER NOT NULL CHECK (sequence_order >= 1),
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (
    priority IN ('critical', 'high', 'medium', 'low')
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_application_roadmap_modules_id_roadmap UNIQUE (id, roadmap_id),
  CONSTRAINT uq_application_roadmap_modules_order UNIQUE (roadmap_id, sequence_order) DEFERRABLE INITIALLY DEFERRED
);

CREATE INDEX idx_application_roadmap_modules_roadmap
  ON public.application_roadmap_modules (roadmap_id, sequence_order);

CREATE TRIGGER trg_application_roadmap_modules_set_updated_at
BEFORE UPDATE ON public.application_roadmap_modules
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.application_roadmap_modules ENABLE ROW LEVEL SECURITY;

CREATE POLICY application_roadmap_modules_select_own
ON public.application_roadmap_modules
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.application_roadmaps ar
    WHERE ar.id = roadmap_id
      AND ar.user_id = auth.uid()
  )
);

CREATE POLICY application_roadmap_modules_select_admin
ON public.application_roadmap_modules
FOR SELECT
TO authenticated
USING (public.is_admin());

CREATE POLICY application_roadmap_modules_insert_own
ON public.application_roadmap_modules
FOR INSERT
TO authenticated
WITH CHECK (
  public.assert_active_user()
  AND EXISTS (
    SELECT 1
    FROM public.application_roadmaps ar
    WHERE ar.id = roadmap_id
      AND ar.user_id = auth.uid()
  )
);

CREATE POLICY application_roadmap_modules_update_own
ON public.application_roadmap_modules
FOR UPDATE
TO authenticated
USING (
  public.assert_active_user()
  AND EXISTS (
    SELECT 1
    FROM public.application_roadmaps ar
    WHERE ar.id = roadmap_id
      AND ar.user_id = auth.uid()
  )
)
WITH CHECK (
  public.assert_active_user()
  AND EXISTS (
    SELECT 1
    FROM public.application_roadmaps ar
    WHERE ar.id = roadmap_id
      AND ar.user_id = auth.uid()
  )
);

CREATE POLICY application_roadmap_modules_delete_own
ON public.application_roadmap_modules
FOR DELETE
TO authenticated
USING (
  public.assert_active_user()
  AND EXISTS (
    SELECT 1
    FROM public.application_roadmaps ar
    WHERE ar.id = roadmap_id
      AND ar.user_id = auth.uid()
  )
);

REVOKE ALL ON TABLE public.application_roadmap_modules FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, DELETE ON TABLE public.application_roadmap_modules TO authenticated;
GRANT UPDATE (phase_key, title, description, sequence_order, priority)
  ON TABLE public.application_roadmap_modules TO authenticated;
GRANT ALL ON TABLE public.application_roadmap_modules TO service_role;

-- 10. Individual topics inside a company application roadmap
CREATE TABLE public.application_roadmap_topics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  module_id UUID NOT NULL,
  roadmap_id UUID NOT NULL,
  application_id UUID NOT NULL,
  canonical_skill_id UUID REFERENCES public.canonical_skills (id) ON DELETE SET NULL,
  skill_id UUID,
  topic_name TEXT NOT NULL CHECK (char_length(btrim(topic_name)) BETWEEN 1 AND 200),
  description TEXT NOT NULL DEFAULT '',
  subtopics JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(subtopics) = 'array'),
  learning_status TEXT NOT NULL CHECK (
    learning_status IN ('covered', 'partially_mastered', 'needs_revision', 'new', 'unknown')
  ),
  completion_status TEXT NOT NULL DEFAULT 'pending' CHECK (
    completion_status IN ('pending', 'in_progress', 'completed', 'optional_revision')
  ),
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (
    priority IN ('critical', 'high', 'medium', 'low')
  ),
  estimated_duration_minutes INTEGER NOT NULL DEFAULT 45 CHECK (
    estimated_duration_minutes BETWEEN 5 AND 2400
  ),
  practice_questions JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (
    jsonb_typeof(practice_questions) = 'array'
  ),
  assessment_checkpoints JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (
    jsonb_typeof(assessment_checkpoints) = 'array'
  ),
  related_requirements JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (
    jsonb_typeof(related_requirements) = 'array'
  ),
  related_rounds JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (
    jsonb_typeof(related_rounds) = 'array'
  ),
  student_notes TEXT NOT NULL DEFAULT '' CHECK (char_length(student_notes) <= 4000),
  is_completed BOOLEAN NOT NULL DEFAULT false,
  revision_completed_at TIMESTAMPTZ,
  sequence_order INTEGER NOT NULL CHECK (sequence_order >= 1),
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT fk_roadmap_topics_module_matches_roadmap
    FOREIGN KEY (module_id, roadmap_id)
    REFERENCES public.application_roadmap_modules (id, roadmap_id)
    ON DELETE CASCADE,
  CONSTRAINT fk_roadmap_topics_roadmap_matches_app
    FOREIGN KEY (roadmap_id, application_id)
    REFERENCES public.application_roadmaps (id, application_id)
    ON DELETE CASCADE,
  CONSTRAINT fk_roadmap_topics_skill_matches_app
    FOREIGN KEY (skill_id, application_id)
    REFERENCES public.application_skills (id, application_id)
    ON DELETE SET NULL
);

CREATE INDEX idx_application_roadmap_topics_module_order
  ON public.application_roadmap_topics (module_id, sequence_order);

CREATE INDEX idx_application_roadmap_topics_app_status
  ON public.application_roadmap_topics (application_id, learning_status, completion_status);

CREATE INDEX idx_application_roadmap_topics_canonical
  ON public.application_roadmap_topics (canonical_skill_id)
  WHERE canonical_skill_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public.sync_app_roadmap_topic_completion()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
BEGIN
  IF NEW.is_completed = true OR NEW.completion_status = 'completed' THEN
    NEW.is_completed := true;
    NEW.completion_status := 'completed';
    IF NEW.completed_at IS NULL THEN
      NEW.completed_at := pg_catalog.now();
    END IF;
  ELSE
    NEW.is_completed := false;
    NEW.completed_at := NULL;
  END IF;

  RETURN NEW;
END;
$$;

ALTER FUNCTION public.sync_app_roadmap_topic_completion() OWNER TO postgres;
REVOKE ALL ON FUNCTION public.sync_app_roadmap_topic_completion() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER trg_application_roadmap_topics_set_updated_at
BEFORE UPDATE ON public.application_roadmap_topics
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_application_roadmap_topics_sync_completion
BEFORE INSERT OR UPDATE OF is_completed, completion_status ON public.application_roadmap_topics
FOR EACH ROW
EXECUTE FUNCTION public.sync_app_roadmap_topic_completion();

ALTER TABLE public.application_roadmap_topics ENABLE ROW LEVEL SECURITY;

CREATE POLICY application_roadmap_topics_select_own
ON public.application_roadmap_topics
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.company_applications ca
    WHERE ca.id = application_id
      AND ca.user_id = auth.uid()
  )
);

CREATE POLICY application_roadmap_topics_select_admin
ON public.application_roadmap_topics
FOR SELECT
TO authenticated
USING (public.is_admin());

CREATE POLICY application_roadmap_topics_insert_own
ON public.application_roadmap_topics
FOR INSERT
TO authenticated
WITH CHECK (
  public.assert_active_user()
  AND EXISTS (
    SELECT 1
    FROM public.company_applications ca
    WHERE ca.id = application_id
      AND ca.user_id = auth.uid()
  )
);

CREATE POLICY application_roadmap_topics_update_own
ON public.application_roadmap_topics
FOR UPDATE
TO authenticated
USING (
  public.assert_active_user()
  AND EXISTS (
    SELECT 1
    FROM public.company_applications ca
    WHERE ca.id = application_id
      AND ca.user_id = auth.uid()
  )
)
WITH CHECK (
  public.assert_active_user()
  AND EXISTS (
    SELECT 1
    FROM public.company_applications ca
    WHERE ca.id = application_id
      AND ca.user_id = auth.uid()
  )
);

CREATE POLICY application_roadmap_topics_delete_own
ON public.application_roadmap_topics
FOR DELETE
TO authenticated
USING (
  public.assert_active_user()
  AND EXISTS (
    SELECT 1
    FROM public.company_applications ca
    WHERE ca.id = application_id
      AND ca.user_id = auth.uid()
  )
);

REVOKE ALL ON TABLE public.application_roadmap_topics FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, DELETE ON TABLE public.application_roadmap_topics TO authenticated;
GRANT UPDATE (
  module_id,
  canonical_skill_id,
  skill_id,
  topic_name,
  description,
  subtopics,
  learning_status,
  completion_status,
  priority,
  estimated_duration_minutes,
  practice_questions,
  assessment_checkpoints,
  related_requirements,
  related_rounds,
  student_notes,
  is_completed,
  revision_completed_at,
  sequence_order
) ON TABLE public.application_roadmap_topics TO authenticated;
GRANT ALL ON TABLE public.application_roadmap_topics TO service_role;

-- 11. Learning resources attached to roadmap topics
CREATE TABLE public.application_roadmap_topic_resources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  topic_id UUID NOT NULL REFERENCES public.application_roadmap_topics (id) ON DELETE CASCADE,
  resource_title TEXT NOT NULL CHECK (char_length(btrim(resource_title)) BETWEEN 1 AND 200),
  resource_url TEXT CHECK (
    resource_url IS NULL
    OR resource_url ~* '^https?://'
    OR resource_url ~ '^/app/'
  ),
  resource_type TEXT NOT NULL DEFAULT 'internal_module' CHECK (
    resource_type IN (
      'internal_module',
      'roadmap_item',
      'coding_practice',
      'aptitude_practice',
      'interview_prep',
      'documentation',
      'guide'
    )
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_application_roadmap_topic_resources_topic
  ON public.application_roadmap_topic_resources (topic_id);

ALTER TABLE public.application_roadmap_topic_resources ENABLE ROW LEVEL SECURITY;

CREATE POLICY application_roadmap_topic_resources_select_own
ON public.application_roadmap_topic_resources
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.application_roadmap_topics t
    JOIN public.company_applications ca ON ca.id = t.application_id
    WHERE t.id = topic_id
      AND ca.user_id = auth.uid()
  )
);

CREATE POLICY application_roadmap_topic_resources_select_admin
ON public.application_roadmap_topic_resources
FOR SELECT
TO authenticated
USING (public.is_admin());

CREATE POLICY application_roadmap_topic_resources_insert_own
ON public.application_roadmap_topic_resources
FOR INSERT
TO authenticated
WITH CHECK (
  public.assert_active_user()
  AND EXISTS (
    SELECT 1
    FROM public.application_roadmap_topics t
    JOIN public.company_applications ca ON ca.id = t.application_id
    WHERE t.id = topic_id
      AND ca.user_id = auth.uid()
  )
);

CREATE POLICY application_roadmap_topic_resources_delete_own
ON public.application_roadmap_topic_resources
FOR DELETE
TO authenticated
USING (
  public.assert_active_user()
  AND EXISTS (
    SELECT 1
    FROM public.application_roadmap_topics t
    JOIN public.company_applications ca ON ca.id = t.application_id
    WHERE t.id = topic_id
      AND ca.user_id = auth.uid()
  )
);

REVOKE ALL ON TABLE public.application_roadmap_topic_resources FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, DELETE ON TABLE public.application_roadmap_topic_resources TO authenticated;
GRANT ALL ON TABLE public.application_roadmap_topic_resources TO service_role;

-- 12. Preparation progress events (idempotent event log for analytics & sync)
CREATE TABLE public.roadmap_progress_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  application_id UUID REFERENCES public.company_applications (id) ON DELETE CASCADE,
  topic_id UUID REFERENCES public.application_roadmap_topics (id) ON DELETE CASCADE,
  canonical_skill_id UUID REFERENCES public.canonical_skills (id) ON DELETE SET NULL,
  event_type TEXT NOT NULL CHECK (
    event_type IN (
      'topic_completed',
      'topic_reopened',
      'topic_revised',
      'global_sync',
      'roadmap_generated',
      'roadmap_regenerated',
      'status_updated'
    )
  ),
  event_key TEXT,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(payload) = 'object'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX uq_roadmap_progress_events_user_key
  ON public.roadmap_progress_events (user_id, event_key)
  WHERE event_key IS NOT NULL;

CREATE INDEX idx_roadmap_progress_events_user_app_created
  ON public.roadmap_progress_events (user_id, application_id, created_at DESC);

ALTER TABLE public.roadmap_progress_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY roadmap_progress_events_select_own
ON public.roadmap_progress_events
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY roadmap_progress_events_select_admin
ON public.roadmap_progress_events
FOR SELECT
TO authenticated
USING (public.is_admin());

CREATE POLICY roadmap_progress_events_insert_own
ON public.roadmap_progress_events
FOR INSERT
TO authenticated
WITH CHECK (
  auth.uid() = user_id
  AND public.assert_active_user()
  AND (
    application_id IS NULL
    OR EXISTS (
      SELECT 1
      FROM public.company_applications ca
      WHERE ca.id = application_id
        AND ca.user_id = auth.uid()
    )
  )
);

CREATE POLICY roadmap_progress_events_delete_own
ON public.roadmap_progress_events
FOR DELETE
TO authenticated
USING (auth.uid() = user_id AND public.assert_active_user());

REVOKE ALL ON TABLE public.roadmap_progress_events FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, DELETE ON TABLE public.roadmap_progress_events TO authenticated;
GRANT ALL ON TABLE public.roadmap_progress_events TO service_role;

-- 13. Transactional RPC for safely reordering selection rounds without order collisions
CREATE OR REPLACE FUNCTION public.reorder_application_rounds(
  p_application_id UUID,
  p_round_ids UUID[]
)
RETURNS SETOF public.application_rounds
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_user_id UUID;
  v_expected_count INTEGER;
  v_supplied_count INTEGER;
  v_matched_count INTEGER;
  v_idx INTEGER;
  v_round_id UUID;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required'
      USING ERRCODE = '42501';
  END IF;

  IF NOT public.assert_active_user() THEN
    RAISE EXCEPTION 'Active account required'
      USING ERRCODE = '42501';
  END IF;

  IF p_application_id IS NULL OR p_round_ids IS NULL THEN
    RAISE EXCEPTION 'application_id and round_ids are required'
      USING ERRCODE = '22023';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.company_applications ca
    WHERE ca.id = p_application_id
      AND ca.user_id = v_user_id
  ) THEN
    RAISE EXCEPTION 'Company application not found'
      USING ERRCODE = 'P0002';
  END IF;

  SELECT pg_catalog.count(*)::INTEGER
  INTO v_expected_count
  FROM public.application_rounds r
  WHERE r.application_id = p_application_id;

  v_supplied_count := pg_catalog.coalesce(pg_catalog.array_length(p_round_ids, 1), 0);

  SELECT pg_catalog.count(DISTINCT r.id)::INTEGER
  INTO v_matched_count
  FROM public.application_rounds r
  WHERE r.application_id = p_application_id
    AND r.id = ANY (p_round_ids);

  IF v_supplied_count <> v_expected_count OR v_matched_count <> v_expected_count THEN
    RAISE EXCEPTION 'Round list must include every round belonging to this application exactly once'
      USING ERRCODE = '22023';
  END IF;

  -- Defer unique constraint checks within transaction
  SET CONSTRAINTS ALL DEFERRED;

  v_idx := 1;
  FOREACH v_round_id IN ARRAY p_round_ids LOOP
    UPDATE public.application_rounds
    SET round_order = v_idx
    WHERE id = v_round_id
      AND application_id = p_application_id;
    v_idx := v_idx + 1;
  END LOOP;

  RETURN QUERY
  SELECT *
  FROM public.application_rounds r
  WHERE r.application_id = p_application_id
  ORDER BY r.round_order ASC;
END;
$$;

ALTER FUNCTION public.reorder_application_rounds(UUID, UUID[]) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.reorder_application_rounds(UUID, UUID[])
  FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.reorder_application_rounds(UUID, UUID[])
  TO authenticated;
