-- Phase 11 Security & Attempt-Integrity Hardening (additive forward migration)
-- Builds on 20261217120000_aptitude_answer_keys_and_rpc.sql and 20261217120500_fix_submit_aptitude_greatest.sql.

-- 1. Additive verified evaluation tracking on practice_attempts so genuine server-graded
--    attempts are unambiguously distinct from unevaluated drafts across all domains.
ALTER TABLE public.practice_attempts
  ADD COLUMN IF NOT EXISTS is_correct BOOLEAN DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS evaluated_at TIMESTAMPTZ DEFAULT NULL;

-- Backfill any pre-existing evaluated aptitude rows cleanly before adding the constraint.
UPDATE public.practice_attempts AS pa
SET
  is_correct = (pa.status = 'solved' AND pa.score = 100),
  evaluated_at = COALESCE(pa.updated_at, pa.created_at)
FROM public.questions AS q
WHERE pa.question_id = q.id
  AND q.domain = 'aptitude'
  AND pa.evaluated_at IS NULL
  AND (
    (pa.status = 'solved' AND pa.score = 100)
    OR (pa.status = 'attempted' AND pa.score = 0)
  );

ALTER TABLE public.practice_attempts
  ADD CONSTRAINT chk_practice_attempts_eval_consistency CHECK (
    (is_correct IS NULL AND evaluated_at IS NULL)
    OR (
      is_correct IS NOT NULL
      AND evaluated_at IS NOT NULL
      AND (
        (is_correct = true AND status = 'solved' AND score = 100)
        OR (is_correct = false AND status = 'attempted' AND score = 0)
      )
    )
  );

CREATE INDEX IF NOT EXISTS idx_practice_attempts_user_question_eval
  ON public.practice_attempts (user_id, question_id, evaluated_at DESC)
  WHERE evaluated_at IS NOT NULL;

-- 2. Prevent answer-key metadata from being stored inside public questions.options JSONB
--    for aptitude questions, and ensure aptitude_answer_keys.correct_option_id always
--    references a valid choice ID of an aptitude question.
ALTER TABLE public.questions
  ADD CONSTRAINT chk_questions_aptitude_no_answer_keys CHECK (
    domain <> 'aptitude'
    OR options IS NULL
    OR jsonb_typeof(options) <> 'object'
    OR NOT (
      options ?| ARRAY[
        'correct_option_id',
        'correctOptionId',
        'correct_answer',
        'correctAnswer',
        'answer_key',
        'answerKey',
        'answer_explanation',
        'explanation'
      ]
    )
  );

CREATE OR REPLACE FUNCTION public.validate_aptitude_answer_key()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_domain TEXT;
  v_options JSONB;
  v_choices JSONB;
  v_normalized_key TEXT;
BEGIN
  v_normalized_key := NULLIF(btrim(COALESCE(NEW.correct_option_id, '')), '');
  IF v_normalized_key IS NULL THEN
    RAISE EXCEPTION 'correct_option_id is required'
      USING ERRCODE = '22023';
  END IF;

  SELECT q.domain, q.options
  INTO v_domain, v_options
  FROM public.questions q
  WHERE q.id = NEW.question_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Referenced question does not exist'
      USING ERRCODE = '23503';
  END IF;

  IF v_domain <> 'aptitude' THEN
    RAISE EXCEPTION 'Answer keys can only be configured for aptitude questions'
      USING ERRCODE = '22023';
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
    WHERE btrim(COALESCE(c ->> 'id', '')) = v_normalized_key
  ) THEN
    RAISE EXCEPTION 'correct_option_id must reference a valid option ID on the question'
      USING ERRCODE = '22023';
  END IF;

  NEW.correct_option_id := v_normalized_key;
  RETURN NEW;
END;
$$;

ALTER FUNCTION public.validate_aptitude_answer_key() OWNER TO postgres;

CREATE TRIGGER trg_aptitude_answer_keys_validate_option
BEFORE INSERT OR UPDATE ON public.aptitude_answer_keys
FOR EACH ROW
EXECUTE FUNCTION public.validate_aptitude_answer_key();

REVOKE ALL ON FUNCTION public.validate_aptitude_answer_key() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.guard_aptitude_question_options_with_key()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_key_option TEXT;
  v_choices JSONB;
BEGIN
  SELECT k.correct_option_id
  INTO v_key_option
  FROM public.aptitude_answer_keys k
  WHERE k.question_id = NEW.id;

  IF FOUND THEN
    IF NEW.domain <> 'aptitude' THEN
      RAISE EXCEPTION 'Cannot change domain away from aptitude while an answer key exists'
        USING ERRCODE = '22023';
    END IF;

    v_choices := CASE
      WHEN jsonb_typeof(NEW.options) = 'object'
           AND jsonb_typeof(NEW.options -> 'choices') = 'array'
        THEN NEW.options -> 'choices'
      WHEN jsonb_typeof(NEW.options) = 'array'
        THEN NEW.options
      ELSE '[]'::jsonb
    END;

    IF NOT EXISTS (
      SELECT 1
      FROM pg_catalog.jsonb_array_elements(v_choices) AS c
      WHERE btrim(COALESCE(c ->> 'id', '')) = btrim(v_key_option)
    ) THEN
      RAISE EXCEPTION 'Updated options must retain the existing answer key option ID'
        USING ERRCODE = '22023';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

ALTER FUNCTION public.guard_aptitude_question_options_with_key() OWNER TO postgres;

CREATE TRIGGER trg_questions_guard_aptitude_key
BEFORE UPDATE OF domain, options ON public.questions
FOR EACH ROW
EXECUTE FUNCTION public.guard_aptitude_question_options_with_key();

REVOKE ALL ON FUNCTION public.guard_aptitude_question_options_with_key() FROM PUBLIC, anon, authenticated;

-- 3. Strengthen practice_attempts integrity trigger:
--    - Non-privileged roles can never set is_correct or evaluated_at directly.
--    - Non-privileged roles can never mutate an already-evaluated attempt.
--    - Aptitude rows cannot be inserted or updated with verified status or non-null score directly.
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

  IF NEW.is_correct IS NOT NULL OR NEW.evaluated_at IS NOT NULL THEN
    RAISE EXCEPTION 'Verified evaluation fields can only be set server-side'
      USING ERRCODE = '42501';
  END IF;

  IF TG_OP = 'UPDATE' THEN
    IF OLD.evaluated_at IS NOT NULL OR OLD.is_correct IS NOT NULL THEN
      RAISE EXCEPTION 'Verified attempts cannot be modified'
        USING ERRCODE = '42501';
    END IF;
  END IF;

  SELECT q.domain
  INTO v_domain
  FROM public.questions q
  WHERE q.id = NEW.question_id;

  IF v_domain = 'aptitude' THEN
    IF TG_OP = 'UPDATE' AND (OLD.score IS NOT NULL OR OLD.status <> 'attempted') THEN
      RAISE EXCEPTION 'Verified aptitude attempts cannot be modified'
        USING ERRCODE = '42501';
    END IF;

    IF NEW.status <> 'attempted' OR NEW.score IS NOT NULL THEN
      RAISE EXCEPTION 'Aptitude scores and verified statuses must be evaluated server-side'
        USING ERRCODE = '42501';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

ALTER FUNCTION public.guard_aptitude_attempt_integrity() OWNER TO postgres;

-- 4. Update submit_aptitude_answer() to record is_correct + evaluated_at atomically
--    with per-(user, question) transaction advisory locking to serialize concurrent submits.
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

  v_time_spent := GREATEST(0, COALESCE(p_time_spent_seconds, 0));

  -- Serialize concurrent submissions from the same student on the same question.
  PERFORM pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtext(v_user_id::text || ':' || p_question_id::text)
  );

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
    is_correct,
    evaluated_at,
    time_spent_seconds,
    submitted_answer
  )
  VALUES (
    v_user_id,
    p_question_id,
    v_status,
    v_score,
    v_is_correct,
    pg_catalog.now(),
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

-- 5. Harden get_aptitude_question_feedback() so:
--    - Only published aptitude questions are eligible.
--    - Only genuine server-evaluated submissions (not arbitrary drafts) authorize feedback.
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
      AND q.is_published = true
  ) THEN
    RAISE EXCEPTION 'Published aptitude question not found'
      USING ERRCODE = 'P0002';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.practice_attempts pa
    WHERE pa.user_id = v_user_id
      AND pa.question_id = p_question_id
      AND pa.evaluated_at IS NOT NULL
      AND pa.is_correct IS NOT NULL
      AND pa.score IN (0, 100)
      AND (
        (pa.is_correct = true AND pa.status = 'solved' AND pa.score = 100)
        OR (pa.is_correct = false AND pa.status = 'attempted' AND pa.score = 0)
      )
  ) THEN
    RAISE EXCEPTION 'Submit an evaluated attempt before viewing answer feedback'
      USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT k.question_id, k.correct_option_id, k.explanation
  FROM public.aptitude_answer_keys k
  WHERE k.question_id = p_question_id;
END;
$$;
