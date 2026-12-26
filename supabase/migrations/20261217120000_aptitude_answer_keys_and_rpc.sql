-- Phase 11: Protected aptitude answer keys, column-restricted explanation access,
-- and atomic server-side MCQ grading & feedback RPCs.

-- 1. Protected answer-key storage (never directly readable by anon or students)
CREATE TABLE public.aptitude_answer_keys (
  question_id UUID PRIMARY KEY REFERENCES public.questions (id) ON DELETE CASCADE,
  correct_option_id TEXT NOT NULL CHECK (char_length(btrim(correct_option_id)) BETWEEN 1 AND 40),
  explanation TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_aptitude_answer_keys_set_updated_at
BEFORE UPDATE ON public.aptitude_answer_keys
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.aptitude_answer_keys ENABLE ROW LEVEL SECURITY;

CREATE POLICY aptitude_answer_keys_select_admin
ON public.aptitude_answer_keys
FOR SELECT
TO authenticated
USING (public.is_admin());

CREATE POLICY aptitude_answer_keys_insert_admin
ON public.aptitude_answer_keys
FOR INSERT
TO authenticated
WITH CHECK (public.is_admin());

CREATE POLICY aptitude_answer_keys_update_admin
ON public.aptitude_answer_keys
FOR UPDATE
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

CREATE POLICY aptitude_answer_keys_delete_admin
ON public.aptitude_answer_keys
FOR DELETE
TO authenticated
USING (public.is_admin());

REVOKE ALL ON TABLE public.aptitude_answer_keys FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.aptitude_answer_keys TO authenticated;
GRANT ALL ON TABLE public.aptitude_answer_keys TO service_role;

-- 2. Remove direct authenticated SELECT on questions.answer_explanation so
-- explanations cannot be fetched through ordinary PostgREST question queries
-- before submission. Existing modules query explicit non-explanation columns.
REVOKE SELECT ON TABLE public.questions FROM PUBLIC, anon, authenticated;
GRANT SELECT (
  id,
  slug,
  title,
  prompt,
  domain,
  difficulty,
  company_tag,
  options,
  is_published,
  created_by,
  created_at,
  updated_at
) ON TABLE public.questions TO authenticated;

-- 3. Prevent direct client-supplied scores or verified statuses for aptitude questions
CREATE OR REPLACE FUNCTION public.guard_aptitude_attempt_integrity()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_domain TEXT;
BEGIN
  IF current_user IN ('postgres', 'supabase_admin', 'service_role') THEN
    RETURN NEW;
  END IF;

  SELECT q.domain
  INTO v_domain
  FROM public.questions q
  WHERE q.id = NEW.question_id;

  IF v_domain = 'aptitude' THEN
    IF NEW.status <> 'attempted' OR NEW.score IS NOT NULL THEN
      RAISE EXCEPTION 'Aptitude scores and verified statuses must be evaluated server-side'
        USING ERRCODE = '42501';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

ALTER FUNCTION public.guard_aptitude_attempt_integrity() OWNER TO postgres;

CREATE TRIGGER trg_practice_attempts_guard_aptitude
BEFORE INSERT OR UPDATE ON public.practice_attempts
FOR EACH ROW
EXECUTE FUNCTION public.guard_aptitude_attempt_integrity();

REVOKE ALL ON FUNCTION public.guard_aptitude_attempt_integrity() FROM PUBLIC, anon, authenticated;

-- 4. Atomic server-side grading RPC for published aptitude MCQs
CREATE OR REPLACE FUNCTION public.submit_aptitude_answer(
  p_question_id UUID,
  p_selected_option TEXT,
  p_time_spent_seconds INTEGER DEFAULT 0
)
RETURNS TABLE (
  attempt_id UUID,
  question_id UUID,
  selected_option TEXT,
  is_correct BOOLEAN,
  correct_option_id TEXT,
  explanation TEXT,
  status TEXT,
  score SMALLINT,
  time_spent_seconds INTEGER,
  submitted_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_user_id UUID;
  v_selected TEXT;
  v_time_spent INTEGER;
  v_options JSONB;
  v_choices JSONB;
  v_correct_option TEXT;
  v_explanation TEXT;
  v_is_correct BOOLEAN;
  v_status TEXT;
  v_score SMALLINT;
  v_attempt_id UUID;
  v_created_at TIMESTAMPTZ;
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

  IF p_question_id IS NULL THEN
    RAISE EXCEPTION 'question_id is required'
      USING ERRCODE = '22023';
  END IF;

  v_selected := NULLIF(btrim(COALESCE(p_selected_option, '')), '');
  IF v_selected IS NULL THEN
    RAISE EXCEPTION 'An answer option must be selected before submission'
      USING ERRCODE = '22023';
  END IF;

  v_time_spent := pg_catalog.greatest(0, COALESCE(p_time_spent_seconds, 0));

  SELECT q.options
  INTO v_options
  FROM public.questions q
  WHERE q.id = p_question_id
    AND q.domain = 'aptitude'
    AND q.is_published = true;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Published aptitude question not found'
      USING ERRCODE = 'P0002';
  END IF;

  v_choices := CASE
    WHEN jsonb_typeof(v_options) = 'object'
         AND jsonb_typeof(v_options -> 'choices') = 'array'
      THEN v_options -> 'choices'
    WHEN jsonb_typeof(v_options) = 'array'
      THEN v_options
    ELSE '[]'::jsonb
  END;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_catalog.jsonb_array_elements(v_choices) AS c
    WHERE btrim(COALESCE(c ->> 'id', '')) = v_selected
  ) THEN
    RAISE EXCEPTION 'Selected option is not valid for this question'
      USING ERRCODE = '22023';
  END IF;

  SELECT k.correct_option_id, k.explanation
  INTO v_correct_option, v_explanation
  FROM public.aptitude_answer_keys k
  WHERE k.question_id = p_question_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Evaluation key is not configured for this question'
      USING ERRCODE = 'P0002';
  END IF;

  v_is_correct := (v_selected = btrim(v_correct_option));
  v_status := CASE WHEN v_is_correct THEN 'solved' ELSE 'attempted' END;
  v_score := CASE WHEN v_is_correct THEN 100 ELSE 0 END;

  INSERT INTO public.practice_attempts (
    user_id,
    question_id,
    status,
    score,
    time_spent_seconds,
    submitted_answer
  )
  VALUES (
    v_user_id,
    p_question_id,
    v_status,
    v_score,
    v_time_spent,
    v_selected
  )
  RETURNING id, created_at
  INTO v_attempt_id, v_created_at;

  RETURN QUERY
  SELECT
    v_attempt_id,
    p_question_id,
    v_selected,
    v_is_correct,
    v_correct_option,
    v_explanation,
    v_status,
    v_score,
    v_time_spent,
    v_created_at;
END;
$$;

ALTER FUNCTION public.submit_aptitude_answer(UUID, TEXT, INTEGER) OWNER TO postgres;

REVOKE ALL ON FUNCTION public.submit_aptitude_answer(UUID, TEXT, INTEGER)
  FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.submit_aptitude_answer(UUID, TEXT, INTEGER)
  TO authenticated;

-- 5. Authorized feedback review RPC for previously attempted aptitude questions
CREATE OR REPLACE FUNCTION public.get_aptitude_question_feedback(
  p_question_id UUID
)
RETURNS TABLE (
  question_id UUID,
  correct_option_id TEXT,
  explanation TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_user_id UUID;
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

  IF p_question_id IS NULL THEN
    RAISE EXCEPTION 'question_id is required'
      USING ERRCODE = '22023';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.questions q
    WHERE q.id = p_question_id
      AND q.domain = 'aptitude'
      AND (q.is_published = true OR public.is_admin())
  ) THEN
    RAISE EXCEPTION 'Aptitude question not found'
      USING ERRCODE = 'P0002';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.practice_attempts pa
    WHERE pa.user_id = v_user_id
      AND pa.question_id = p_question_id
  ) THEN
    RAISE EXCEPTION 'Submit an attempt before viewing answer feedback'
      USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT k.question_id, k.correct_option_id, k.explanation
  FROM public.aptitude_answer_keys k
  WHERE k.question_id = p_question_id;
END;
$$;

ALTER FUNCTION public.get_aptitude_question_feedback(UUID) OWNER TO postgres;

REVOKE ALL ON FUNCTION public.get_aptitude_question_feedback(UUID)
  FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_aptitude_question_feedback(UUID)
  TO authenticated;
