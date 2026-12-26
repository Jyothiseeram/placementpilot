-- Phase 12 (Stage 2): Technical & HR Interview Reference Answers, Guards & Scoped RPC
-- Preserves all Phase 11 aptitude protections, questions.answer_explanation revokes,
-- coding Phase 10A draft behavior, and bookmarks semantics.

-- 1. Prevent reference answers from being embedded inside public questions.options JSONB
--    for interview domains (technical, hr, system-design).
ALTER TABLE public.questions
  ADD CONSTRAINT chk_questions_interview_no_ref_answers CHECK (
    domain NOT IN ('technical', 'hr', 'system-design')
    OR options IS NULL
    OR jsonb_typeof(options) <> 'object'
    OR NOT (
      options ?| ARRAY[
        'reference_answer',
        'referenceAnswer',
        'sample_answer',
        'sampleAnswer',
        'sample_response',
        'sampleResponse',
        'star_sample',
        'starSample',
        'answer_explanation',
        'explanation',
        'correct_option_id',
        'correctOptionId'
      ]
    )
  );

-- 2. Protected interview reference answers table (never directly readable by anon or students)
CREATE TABLE public.interview_reference_answers (
  question_id UUID PRIMARY KEY REFERENCES public.questions (id) ON DELETE CASCADE,
  reference_answer TEXT NOT NULL DEFAULT '',
  key_points JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(key_points) = 'array'),
  sample_code JSONB CHECK (sample_code IS NULL OR jsonb_typeof(sample_code) = 'object'),
  star_sample JSONB CHECK (star_sample IS NULL OR jsonb_typeof(star_sample) = 'object'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_interview_reference_answers_set_updated_at
BEFORE UPDATE ON public.interview_reference_answers
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.validate_interview_reference_question()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_domain TEXT;
BEGIN
  SELECT q.domain
  INTO v_domain
  FROM public.questions q
  WHERE q.id = NEW.question_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Referenced question does not exist'
      USING ERRCODE = '23503';
  END IF;

  IF v_domain NOT IN ('technical', 'hr', 'system-design') THEN
    RAISE EXCEPTION 'Interview reference answers can only be attached to technical, hr, or system-design questions'
      USING ERRCODE = '22023';
  END IF;

  RETURN NEW;
END;
$$;

ALTER FUNCTION public.validate_interview_reference_question() OWNER TO postgres;

CREATE TRIGGER trg_interview_reference_answers_validate_domain
BEFORE INSERT OR UPDATE ON public.interview_reference_answers
FOR EACH ROW
EXECUTE FUNCTION public.validate_interview_reference_question();

REVOKE ALL ON FUNCTION public.validate_interview_reference_question() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.guard_interview_question_domain_with_ref()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NEW.domain NOT IN ('technical', 'hr', 'system-design')
     AND EXISTS (
       SELECT 1
       FROM public.interview_reference_answers r
       WHERE r.question_id = NEW.id
     ) THEN
    RAISE EXCEPTION 'Cannot change domain away from interview domains while a reference answer exists'
      USING ERRCODE = '22023';
  END IF;

  RETURN NEW;
END;
$$;

ALTER FUNCTION public.guard_interview_question_domain_with_ref() OWNER TO postgres;

CREATE TRIGGER trg_questions_guard_interview_ref_domain
BEFORE UPDATE OF domain ON public.questions
FOR EACH ROW
EXECUTE FUNCTION public.guard_interview_question_domain_with_ref();

REVOKE ALL ON FUNCTION public.guard_interview_question_domain_with_ref() FROM PUBLIC, anon, authenticated;

ALTER TABLE public.interview_reference_answers ENABLE ROW LEVEL SECURITY;

CREATE POLICY interview_reference_answers_select_admin
ON public.interview_reference_answers
FOR SELECT
TO authenticated
USING (public.is_admin());

CREATE POLICY interview_reference_answers_insert_admin
ON public.interview_reference_answers
FOR INSERT
TO authenticated
WITH CHECK (public.is_admin());

CREATE POLICY interview_reference_answers_update_admin
ON public.interview_reference_answers
FOR UPDATE
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

CREATE POLICY interview_reference_answers_delete_admin
ON public.interview_reference_answers
FOR DELETE
TO authenticated
USING (public.is_admin());

REVOKE ALL ON TABLE public.interview_reference_answers FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.interview_reference_answers TO authenticated;
GRANT ALL ON TABLE public.interview_reference_answers TO service_role;

-- 3. Prevent students from fabricating 'solved' statuses or evaluation scores on interview questions
--    while keeping Phase 10A coding and Phase 11 aptitude behavior completely intact.
CREATE OR REPLACE FUNCTION public.guard_interview_attempt_integrity()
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

  IF v_domain IN ('technical', 'hr', 'system-design') THEN
    IF NEW.status NOT IN ('attempted', 'reviewed') THEN
      RAISE EXCEPTION 'Interview responses only support attempted or reviewed statuses'
        USING ERRCODE = '42501';
    END IF;

    IF NEW.score IS NOT NULL OR NEW.is_correct IS NOT NULL OR NEW.evaluated_at IS NOT NULL THEN
      RAISE EXCEPTION 'Evaluation scores and verification fields are not permitted on subjective interview responses'
        USING ERRCODE = '42501';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

ALTER FUNCTION public.guard_interview_attempt_integrity() OWNER TO postgres;

CREATE TRIGGER trg_practice_attempts_guard_interview
BEFORE INSERT OR UPDATE ON public.practice_attempts
FOR EACH ROW
EXECUTE FUNCTION public.guard_interview_attempt_integrity();

REVOKE ALL ON FUNCTION public.guard_interview_attempt_integrity() FROM PUBLIC, anon, authenticated;

-- 4. Narrowly scoped SECURITY DEFINER RPC for published interview reference answers
CREATE OR REPLACE FUNCTION public.get_interview_question_reference(
  p_question_id UUID
)
RETURNS TABLE (
  question_id UUID,
  domain TEXT,
  reference_answer TEXT,
  key_points JSONB,
  sample_code JSONB,
  star_sample JSONB
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_user_id UUID;
  v_domain TEXT;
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

  SELECT q.domain
  INTO v_domain
  FROM public.questions q
  WHERE q.id = p_question_id
    AND q.domain IN ('technical', 'hr', 'system-design')
    AND q.is_published = true;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Published interview question not found'
      USING ERRCODE = 'P0002';
  END IF;

  RETURN QUERY
  SELECT
    r.question_id,
    v_domain,
    r.reference_answer,
    r.key_points,
    r.sample_code,
    r.star_sample
  FROM public.interview_reference_answers r
  WHERE r.question_id = p_question_id;
END;
$$;

ALTER FUNCTION public.get_interview_question_reference(UUID) OWNER TO postgres;

REVOKE ALL ON FUNCTION public.get_interview_question_reference(UUID)
  FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_interview_question_reference(UUID)
  TO authenticated;
