-- Phase 5: Core PlacementPilot backend schema (local migration — not yet applied)
-- Builds incrementally on 20261215180000_profiles_and_auth.sql:
-- reuses public.profiles, public.set_updated_at(), public.is_admin(), and public.assert_active_user().

-- 1. Student preparation preferences (1:1 extension of public.profiles)
CREATE TABLE public.student_preferences (
  user_id UUID PRIMARY KEY REFERENCES public.profiles (id) ON DELETE CASCADE,
  target_role TEXT CHECK (
    target_role IS NULL OR char_length(btrim(target_role)) BETWEEN 1 AND 100
  ),
  target_graduation_month SMALLINT CHECK (
    target_graduation_month IS NULL OR target_graduation_month BETWEEN 1 AND 12
  ),
  preferred_domains TEXT[] NOT NULL DEFAULT '{}' CHECK (
    preferred_domains <@ ARRAY['coding', 'aptitude', 'technical', 'hr', 'system-design']::TEXT[]
  ),
  daily_study_minutes INTEGER NOT NULL DEFAULT 60 CHECK (
    daily_study_minutes BETWEEN 10 AND 720
  ),
  onboarding_completed BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_student_preferences_onboarding
  ON public.student_preferences (onboarding_completed);

-- 2. Learning roadmaps & ordered curriculum items
CREATE TABLE public.roadmaps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  title TEXT NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 160),
  description TEXT NOT NULL DEFAULT '',
  domain TEXT NOT NULL CHECK (
    domain IN ('coding', 'aptitude', 'technical', 'hr', 'system-design')
  ),
  target_role TEXT CHECK (
    target_role IS NULL OR char_length(btrim(target_role)) BETWEEN 1 AND 100
  ),
  difficulty TEXT NOT NULL DEFAULT 'easy' CHECK (
    difficulty IN ('easy', 'medium', 'hard')
  ),
  duration_weeks INTEGER CHECK (
    duration_weeks IS NULL OR duration_weeks BETWEEN 1 AND 104
  ),
  item_count INTEGER NOT NULL DEFAULT 0 CHECK (item_count >= 0),
  is_published BOOLEAN NOT NULL DEFAULT false,
  created_by UUID REFERENCES public.profiles (id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_roadmaps_published_domain
  ON public.roadmaps (is_published, domain, difficulty);

CREATE INDEX idx_roadmaps_created_by
  ON public.roadmaps (created_by)
  WHERE created_by IS NOT NULL;

CREATE TABLE public.roadmap_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  roadmap_id UUID NOT NULL REFERENCES public.roadmaps (id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 200),
  description TEXT NOT NULL DEFAULT '',
  domain TEXT NOT NULL CHECK (
    domain IN ('coding', 'aptitude', 'technical', 'hr', 'system-design')
  ),
  difficulty TEXT NOT NULL DEFAULT 'easy' CHECK (
    difficulty IN ('easy', 'medium', 'hard')
  ),
  estimated_minutes INTEGER NOT NULL DEFAULT 30 CHECK (
    estimated_minutes BETWEEN 1 AND 1200
  ),
  sort_order INTEGER NOT NULL CHECK (sort_order >= 0),
  resource_url TEXT CHECK (
    resource_url IS NULL OR resource_url ~* '^https?://'
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_roadmap_items_order UNIQUE (roadmap_id, sort_order),
  CONSTRAINT uq_roadmap_items_id_roadmap UNIQUE (id, roadmap_id)
);

CREATE INDEX idx_roadmap_items_roadmap_order
  ON public.roadmap_items (roadmap_id, sort_order);

-- 3. Student roadmap progress
CREATE TABLE public.student_roadmap_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  roadmap_id UUID NOT NULL REFERENCES public.roadmaps (id) ON DELETE CASCADE,
  roadmap_item_id UUID NOT NULL,
  status TEXT NOT NULL DEFAULT 'not_started' CHECK (
    status IN ('not_started', 'in_progress', 'completed')
  ),
  notes TEXT,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT fk_progress_item_matches_roadmap
    FOREIGN KEY (roadmap_item_id, roadmap_id)
    REFERENCES public.roadmap_items (id, roadmap_id)
    ON DELETE CASCADE,
  CONSTRAINT uq_student_roadmap_progress_user_item
    UNIQUE (user_id, roadmap_item_id)
);

CREATE INDEX idx_student_roadmap_progress_user_roadmap
  ON public.student_roadmap_progress (user_id, roadmap_id, status);

-- 4. Practice question bank & student attempts
CREATE TABLE public.questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  title TEXT NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 200),
  prompt TEXT NOT NULL CHECK (char_length(btrim(prompt)) > 0),
  domain TEXT NOT NULL CHECK (
    domain IN ('coding', 'aptitude', 'technical', 'hr', 'system-design')
  ),
  difficulty TEXT NOT NULL DEFAULT 'easy' CHECK (
    difficulty IN ('easy', 'medium', 'hard')
  ),
  company_tag TEXT CHECK (
    company_tag IS NULL OR char_length(btrim(company_tag)) BETWEEN 1 AND 80
  ),
  options JSONB,
  answer_explanation TEXT,
  is_published BOOLEAN NOT NULL DEFAULT false,
  created_by UUID REFERENCES public.profiles (id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_questions_published_domain_diff
  ON public.questions (is_published, domain, difficulty);

CREATE INDEX idx_questions_company_tag
  ON public.questions (company_tag)
  WHERE company_tag IS NOT NULL;

CREATE TABLE public.practice_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES public.questions (id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'attempted' CHECK (
    status IN ('attempted', 'solved', 'reviewed')
  ),
  score SMALLINT CHECK (score IS NULL OR score BETWEEN 0 AND 100),
  time_spent_seconds INTEGER NOT NULL DEFAULT 0 CHECK (time_spent_seconds >= 0),
  submitted_answer TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_practice_attempts_user_created
  ON public.practice_attempts (user_id, created_at DESC);

CREATE INDEX idx_practice_attempts_user_question
  ON public.practice_attempts (user_id, question_id);

-- 5. Student bookmarks & private study notes
CREATE TABLE public.bookmarks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  target_type TEXT NOT NULL CHECK (target_type IN ('question', 'roadmap_item')),
  question_id UUID REFERENCES public.questions (id) ON DELETE CASCADE,
  roadmap_item_id UUID REFERENCES public.roadmap_items (id) ON DELETE CASCADE,
  private_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_bookmarks_exactly_one_target CHECK (
    (target_type = 'question' AND question_id IS NOT NULL AND roadmap_item_id IS NULL)
    OR (target_type = 'roadmap_item' AND roadmap_item_id IS NOT NULL AND question_id IS NULL)
  )
);

CREATE UNIQUE INDEX uq_bookmarks_user_question
  ON public.bookmarks (user_id, question_id)
  WHERE question_id IS NOT NULL;

CREATE UNIQUE INDEX uq_bookmarks_user_roadmap_item
  ON public.bookmarks (user_id, roadmap_item_id)
  WHERE roadmap_item_id IS NOT NULL;

CREATE INDEX idx_bookmarks_user_created
  ON public.bookmarks (user_id, created_at DESC);

-- 6. Minimal, necessary trigger functions
CREATE OR REPLACE FUNCTION public.sync_roadmap_item_count()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.roadmaps
    SET item_count = (
      SELECT pg_catalog.count(*)::INTEGER
      FROM public.roadmap_items
      WHERE roadmap_id = NEW.roadmap_id
    )
    WHERE id = NEW.roadmap_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.roadmaps
    SET item_count = (
      SELECT pg_catalog.count(*)::INTEGER
      FROM public.roadmap_items
      WHERE roadmap_id = OLD.roadmap_id
    )
    WHERE id = OLD.roadmap_id;
    RETURN OLD;
  ELSIF TG_OP = 'UPDATE' AND NEW.roadmap_id IS DISTINCT FROM OLD.roadmap_id THEN
    UPDATE public.roadmaps
    SET item_count = (
      SELECT pg_catalog.count(*)::INTEGER
      FROM public.roadmap_items
      WHERE roadmap_id = OLD.roadmap_id
    )
    WHERE id = OLD.roadmap_id;

    UPDATE public.roadmaps
    SET item_count = (
      SELECT pg_catalog.count(*)::INTEGER
      FROM public.roadmap_items
      WHERE roadmap_id = NEW.roadmap_id
    )
    WHERE id = NEW.roadmap_id;
    RETURN NEW;
  END IF;

  RETURN NULL;
END;
$$;

ALTER FUNCTION public.sync_roadmap_item_count() OWNER TO postgres;

CREATE OR REPLACE FUNCTION public.sync_progress_completed_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
BEGIN
  IF NEW.status = 'completed' THEN
    IF NEW.completed_at IS NULL THEN
      NEW.completed_at := pg_catalog.now();
    END IF;
  ELSE
    NEW.completed_at := NULL;
  END IF;

  RETURN NEW;
END;
$$;

ALTER FUNCTION public.sync_progress_completed_at() OWNER TO postgres;

-- 7. Triggers
CREATE TRIGGER trg_student_preferences_set_updated_at
BEFORE UPDATE ON public.student_preferences
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_roadmaps_set_updated_at
BEFORE UPDATE ON public.roadmaps
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_roadmap_items_set_updated_at
BEFORE UPDATE ON public.roadmap_items
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_roadmap_items_sync_count
AFTER INSERT OR DELETE OR UPDATE OF roadmap_id ON public.roadmap_items
FOR EACH ROW
EXECUTE FUNCTION public.sync_roadmap_item_count();

CREATE TRIGGER trg_student_roadmap_progress_set_updated_at
BEFORE UPDATE ON public.student_roadmap_progress
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_student_roadmap_progress_completed_at
BEFORE INSERT OR UPDATE OF status ON public.student_roadmap_progress
FOR EACH ROW
EXECUTE FUNCTION public.sync_progress_completed_at();

CREATE TRIGGER trg_questions_set_updated_at
BEFORE UPDATE ON public.questions
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_practice_attempts_set_updated_at
BEFORE UPDATE ON public.practice_attempts
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_bookmarks_set_updated_at
BEFORE UPDATE ON public.bookmarks
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

-- 8. Row Level Security
ALTER TABLE public.student_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roadmaps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roadmap_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_roadmap_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.practice_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookmarks ENABLE ROW LEVEL SECURITY;

-- student_preferences policies
CREATE POLICY student_preferences_select_own
ON public.student_preferences
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY student_preferences_select_admin
ON public.student_preferences
FOR SELECT
TO authenticated
USING (public.is_admin());

CREATE POLICY student_preferences_insert_own
ON public.student_preferences
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id AND public.assert_active_user());

CREATE POLICY student_preferences_update_own
ON public.student_preferences
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id AND public.assert_active_user())
WITH CHECK (auth.uid() = user_id AND public.assert_active_user());

-- roadmaps policies (published readable publicly; drafts & writes admin-only)
CREATE POLICY roadmaps_select_published
ON public.roadmaps
FOR SELECT
TO anon, authenticated
USING (is_published = true);

CREATE POLICY roadmaps_select_admin
ON public.roadmaps
FOR SELECT
TO authenticated
USING (public.is_admin());

CREATE POLICY roadmaps_insert_admin
ON public.roadmaps
FOR INSERT
TO authenticated
WITH CHECK (public.is_admin());

CREATE POLICY roadmaps_update_admin
ON public.roadmaps
FOR UPDATE
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

CREATE POLICY roadmaps_delete_admin
ON public.roadmaps
FOR DELETE
TO authenticated
USING (public.is_admin());

-- roadmap_items policies (items under published roadmaps readable publicly; writes admin-only)
CREATE POLICY roadmap_items_select_published
ON public.roadmap_items
FOR SELECT
TO anon, authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.roadmaps r
    WHERE r.id = roadmap_id
      AND r.is_published = true
  )
);

CREATE POLICY roadmap_items_select_admin
ON public.roadmap_items
FOR SELECT
TO authenticated
USING (public.is_admin());

CREATE POLICY roadmap_items_insert_admin
ON public.roadmap_items
FOR INSERT
TO authenticated
WITH CHECK (public.is_admin());

CREATE POLICY roadmap_items_update_admin
ON public.roadmap_items
FOR UPDATE
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

CREATE POLICY roadmap_items_delete_admin
ON public.roadmap_items
FOR DELETE
TO authenticated
USING (public.is_admin());

-- student_roadmap_progress policies
CREATE POLICY student_roadmap_progress_select_own
ON public.student_roadmap_progress
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY student_roadmap_progress_select_admin
ON public.student_roadmap_progress
FOR SELECT
TO authenticated
USING (public.is_admin());

CREATE POLICY student_roadmap_progress_insert_own
ON public.student_roadmap_progress
FOR INSERT
TO authenticated
WITH CHECK (
  auth.uid() = user_id
  AND public.assert_active_user()
  AND (
    public.is_admin()
    OR EXISTS (
      SELECT 1
      FROM public.roadmaps r
      WHERE r.id = roadmap_id
        AND r.is_published = true
    )
  )
);

CREATE POLICY student_roadmap_progress_update_own
ON public.student_roadmap_progress
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id AND public.assert_active_user())
WITH CHECK (auth.uid() = user_id AND public.assert_active_user());

CREATE POLICY student_roadmap_progress_delete_own
ON public.student_roadmap_progress
FOR DELETE
TO authenticated
USING (auth.uid() = user_id AND public.assert_active_user());

-- questions policies (published readable by active authenticated users; drafts & writes admin-only)
CREATE POLICY questions_select_published
ON public.questions
FOR SELECT
TO authenticated
USING (is_published = true AND public.assert_active_user());

CREATE POLICY questions_select_admin
ON public.questions
FOR SELECT
TO authenticated
USING (public.is_admin());

CREATE POLICY questions_insert_admin
ON public.questions
FOR INSERT
TO authenticated
WITH CHECK (public.is_admin());

CREATE POLICY questions_update_admin
ON public.questions
FOR UPDATE
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

CREATE POLICY questions_delete_admin
ON public.questions
FOR DELETE
TO authenticated
USING (public.is_admin());

-- practice_attempts policies
CREATE POLICY practice_attempts_select_own
ON public.practice_attempts
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY practice_attempts_select_admin
ON public.practice_attempts
FOR SELECT
TO authenticated
USING (public.is_admin());

CREATE POLICY practice_attempts_insert_own
ON public.practice_attempts
FOR INSERT
TO authenticated
WITH CHECK (
  auth.uid() = user_id
  AND public.assert_active_user()
  AND (
    public.is_admin()
    OR EXISTS (
      SELECT 1
      FROM public.questions q
      WHERE q.id = question_id
        AND q.is_published = true
    )
  )
);

CREATE POLICY practice_attempts_update_own
ON public.practice_attempts
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id AND public.assert_active_user())
WITH CHECK (auth.uid() = user_id AND public.assert_active_user());

CREATE POLICY practice_attempts_delete_own
ON public.practice_attempts
FOR DELETE
TO authenticated
USING (auth.uid() = user_id AND public.assert_active_user());

-- bookmarks policies
CREATE POLICY bookmarks_select_own
ON public.bookmarks
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY bookmarks_select_admin
ON public.bookmarks
FOR SELECT
TO authenticated
USING (public.is_admin());

CREATE POLICY bookmarks_insert_own
ON public.bookmarks
FOR INSERT
TO authenticated
WITH CHECK (
  auth.uid() = user_id
  AND public.assert_active_user()
  AND (
    public.is_admin()
    OR (
      target_type = 'question'
      AND EXISTS (
        SELECT 1
        FROM public.questions q
        WHERE q.id = question_id
          AND q.is_published = true
      )
    )
    OR (
      target_type = 'roadmap_item'
      AND EXISTS (
        SELECT 1
        FROM public.roadmap_items ri
        JOIN public.roadmaps r ON r.id = ri.roadmap_id
        WHERE ri.id = roadmap_item_id
          AND r.is_published = true
      )
    )
  )
);

CREATE POLICY bookmarks_update_own
ON public.bookmarks
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id AND public.assert_active_user())
WITH CHECK (auth.uid() = user_id AND public.assert_active_user());

CREATE POLICY bookmarks_delete_own
ON public.bookmarks
FOR DELETE
TO authenticated
USING (auth.uid() = user_id AND public.assert_active_user());

-- 9. Explicit Table, Column & Function Grants / Revokes
REVOKE ALL ON TABLE public.student_preferences FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT ON TABLE public.student_preferences TO authenticated;
GRANT UPDATE (
  target_role,
  target_graduation_month,
  preferred_domains,
  daily_study_minutes,
  onboarding_completed
) ON TABLE public.student_preferences TO authenticated;
GRANT ALL ON TABLE public.student_preferences TO service_role;

REVOKE ALL ON TABLE public.roadmaps FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.roadmaps TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON TABLE public.roadmaps TO authenticated;
GRANT ALL ON TABLE public.roadmaps TO service_role;

REVOKE ALL ON TABLE public.roadmap_items FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.roadmap_items TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON TABLE public.roadmap_items TO authenticated;
GRANT ALL ON TABLE public.roadmap_items TO service_role;

REVOKE ALL ON TABLE public.student_roadmap_progress FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, DELETE ON TABLE public.student_roadmap_progress TO authenticated;
GRANT UPDATE (status, notes) ON TABLE public.student_roadmap_progress TO authenticated;
GRANT ALL ON TABLE public.student_roadmap_progress TO service_role;

REVOKE ALL ON TABLE public.questions FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.questions TO authenticated;
GRANT ALL ON TABLE public.questions TO service_role;

REVOKE ALL ON TABLE public.practice_attempts FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, DELETE ON TABLE public.practice_attempts TO authenticated;
GRANT UPDATE (
  status,
  score,
  time_spent_seconds,
  submitted_answer
) ON TABLE public.practice_attempts TO authenticated;
GRANT ALL ON TABLE public.practice_attempts TO service_role;

REVOKE ALL ON TABLE public.bookmarks FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, DELETE ON TABLE public.bookmarks TO authenticated;
GRANT UPDATE (private_note) ON TABLE public.bookmarks TO authenticated;
GRANT ALL ON TABLE public.bookmarks TO service_role;

REVOKE ALL ON FUNCTION public.sync_roadmap_item_count() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.sync_progress_completed_at() FROM PUBLIC, anon, authenticated;
