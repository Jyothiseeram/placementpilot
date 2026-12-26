-- Forward fix: GREATEST is a SQL syntactic expression in PostgreSQL rather than a pg_catalog function.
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
