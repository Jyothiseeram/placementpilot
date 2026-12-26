-- Forward fix: check OLD.evaluated_at / OLD.is_correct on UPDATE before checking NEW.is_correct / NEW.evaluated_at
-- so attempting to update a verified attempt raises the clearer immutability error message.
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

  IF TG_OP = 'UPDATE' THEN
    IF OLD.evaluated_at IS NOT NULL OR OLD.is_correct IS NOT NULL THEN
      RAISE EXCEPTION 'Verified attempts cannot be modified'
        USING ERRCODE = '42501';
    END IF;
  END IF;

  IF NEW.is_correct IS NOT NULL OR NEW.evaluated_at IS NOT NULL THEN
    RAISE EXCEPTION 'Verified evaluation fields can only be set server-side'
      USING ERRCODE = '42501';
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
