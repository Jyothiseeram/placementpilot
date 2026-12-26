-- Phase 13 (Stage 2): Study Planner & Daily Learning Scheduler Schema, RLS & Timer RPCs
-- Preserves all Phase 11 aptitude and Phase 12 interview security protections.

-- 1. Student-owned study tasks table
CREATE TABLE public.study_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 160),
  description TEXT NOT NULL DEFAULT '' CHECK (char_length(description) <= 2000),
  notes TEXT NOT NULL DEFAULT '' CHECK (char_length(notes) <= 4000),
  category TEXT NOT NULL CHECK (
    category IN ('coding', 'aptitude', 'technical', 'hr', 'roadmaps', 'general')
  ),
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (
    priority IN ('low', 'medium', 'high', 'urgent')
  ),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (
    status IN ('pending', 'in_progress', 'completed', 'cancelled')
  ),
  scheduled_date DATE NOT NULL,
  start_time TIME,
  deadline DATE,
  estimated_duration_minutes INTEGER NOT NULL DEFAULT 30 CHECK (
    estimated_duration_minutes BETWEEN 1 AND 720
  ),
  actual_duration_minutes INTEGER NOT NULL DEFAULT 0 CHECK (
    actual_duration_minutes BETWEEN 0 AND 14400
  ),
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_study_tasks_user_date_status
  ON public.study_tasks (user_id, scheduled_date, status);

CREATE INDEX idx_study_tasks_user_deadline
  ON public.study_tasks (user_id, deadline)
  WHERE deadline IS NOT NULL;

CREATE INDEX idx_study_tasks_user_category
  ON public.study_tasks (user_id, category);

CREATE TRIGGER trg_study_tasks_set_updated_at
BEFORE UPDATE ON public.study_tasks
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.sync_study_task_completed_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
BEGIN
  IF NEW.status = 'completed' THEN
    IF TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'completed' OR NEW.completed_at IS NULL THEN
      NEW.completed_at := pg_catalog.now();
    END IF;
  ELSE
    NEW.completed_at := NULL;
  END IF;

  RETURN NEW;
END;
$$;

ALTER FUNCTION public.sync_study_task_completed_at() OWNER TO postgres;

CREATE TRIGGER trg_study_tasks_sync_completed_at
BEFORE INSERT OR UPDATE OF status ON public.study_tasks
FOR EACH ROW
EXECUTE FUNCTION public.sync_study_task_completed_at();

REVOKE ALL ON FUNCTION public.sync_study_task_completed_at() FROM PUBLIC, anon, authenticated;

ALTER TABLE public.study_tasks ENABLE ROW LEVEL SECURITY;

CREATE POLICY study_tasks_select_own
ON public.study_tasks
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY study_tasks_select_admin
ON public.study_tasks
FOR SELECT
TO authenticated
USING (public.is_admin());

CREATE POLICY study_tasks_insert_own
ON public.study_tasks
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id AND public.assert_active_user());

CREATE POLICY study_tasks_update_own
ON public.study_tasks
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id AND public.assert_active_user())
WITH CHECK (auth.uid() = user_id AND public.assert_active_user());

CREATE POLICY study_tasks_delete_own
ON public.study_tasks
FOR DELETE
TO authenticated
USING (auth.uid() = user_id AND public.assert_active_user());

REVOKE ALL ON TABLE public.study_tasks FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, DELETE ON TABLE public.study_tasks TO authenticated;
GRANT UPDATE (
  title,
  description,
  notes,
  category,
  priority,
  status,
  scheduled_date,
  start_time,
  deadline,
  estimated_duration_minutes,
  actual_duration_minutes
) ON TABLE public.study_tasks TO authenticated;
GRANT ALL ON TABLE public.study_tasks TO service_role;

-- 2. Authoritative server-backed study timer sessions table (read-only directly; mutated via RPCs)
CREATE TABLE public.study_timer_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  task_id UUID NOT NULL REFERENCES public.study_tasks (id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'running' CHECK (status IN ('running', 'paused', 'stopped')),
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_resumed_at TIMESTAMPTZ,
  accumulated_seconds INTEGER NOT NULL DEFAULT 0 CHECK (accumulated_seconds >= 0),
  ended_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_study_timer_state_consistency CHECK (
    (status = 'running' AND last_resumed_at IS NOT NULL AND ended_at IS NULL)
    OR (status = 'paused' AND last_resumed_at IS NULL AND ended_at IS NULL)
    OR (status = 'stopped' AND last_resumed_at IS NULL AND ended_at IS NOT NULL)
  )
);

CREATE UNIQUE INDEX uq_study_timer_one_active_per_user
  ON public.study_timer_sessions (user_id)
  WHERE status IN ('running', 'paused');

CREATE INDEX idx_study_timer_sessions_user_task
  ON public.study_timer_sessions (user_id, task_id, created_at DESC);

CREATE TRIGGER trg_study_timer_sessions_set_updated_at
BEFORE UPDATE ON public.study_timer_sessions
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.study_timer_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY study_timer_sessions_select_own
ON public.study_timer_sessions
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY study_timer_sessions_select_admin
ON public.study_timer_sessions
FOR SELECT
TO authenticated
USING (public.is_admin());

REVOKE ALL ON TABLE public.study_timer_sessions FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.study_timer_sessions TO authenticated;
GRANT ALL ON TABLE public.study_timer_sessions TO service_role;

-- 3. Atomic SECURITY DEFINER Timer RPCs
CREATE OR REPLACE FUNCTION public.start_study_timer(p_task_id UUID)
RETURNS SETOF public.study_timer_sessions
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_user_id UUID;
  v_task_status TEXT;
  v_now TIMESTAMPTZ := pg_catalog.now();
  v_session public.study_timer_sessions;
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

  IF p_task_id IS NULL THEN
    RAISE EXCEPTION 'task_id is required'
      USING ERRCODE = '22023';
  END IF;

  PERFORM pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtext('study_timer:' || v_user_id::text)
  );

  SELECT t.status
  INTO v_task_status
  FROM public.study_tasks t
  WHERE t.id = p_task_id
    AND t.user_id = v_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Study task not found'
      USING ERRCODE = 'P0002';
  END IF;

  IF v_task_status = 'cancelled' THEN
    RAISE EXCEPTION 'Cannot start timer on a cancelled study task'
      USING ERRCODE = '22023';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.study_timer_sessions s
    WHERE s.user_id = v_user_id
      AND s.status IN ('running', 'paused')
  ) THEN
    RAISE EXCEPTION 'An active study timer session already exists'
      USING ERRCODE = '22023';
  END IF;

  IF v_task_status = 'pending' THEN
    UPDATE public.study_tasks
    SET status = 'in_progress'
    WHERE id = p_task_id
      AND user_id = v_user_id;
  END IF;

  INSERT INTO public.study_timer_sessions (
    user_id,
    task_id,
    status,
    started_at,
    last_resumed_at,
    accumulated_seconds
  )
  VALUES (
    v_user_id,
    p_task_id,
    'running',
    v_now,
    v_now,
    0
  )
  RETURNING *
  INTO v_session;

  RETURN NEXT v_session;
END;
$$;

ALTER FUNCTION public.start_study_timer(UUID) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.start_study_timer(UUID) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.start_study_timer(UUID) TO authenticated;

CREATE OR REPLACE FUNCTION public.pause_study_timer(p_session_id UUID)
RETURNS SETOF public.study_timer_sessions
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_user_id UUID;
  v_now TIMESTAMPTZ := pg_catalog.now();
  v_session public.study_timer_sessions;
  v_delta INTEGER;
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

  IF p_session_id IS NULL THEN
    RAISE EXCEPTION 'session_id is required'
      USING ERRCODE = '22023';
  END IF;

  SELECT *
  INTO v_session
  FROM public.study_timer_sessions s
  WHERE s.id = p_session_id
    AND s.user_id = v_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Study timer session not found'
      USING ERRCODE = 'P0002';
  END IF;

  IF v_session.status <> 'running' THEN
    RAISE EXCEPTION 'Only a running timer session can be paused'
      USING ERRCODE = '22023';
  END IF;

  v_delta := GREATEST(
    0,
    pg_catalog.floor(EXTRACT(EPOCH FROM (v_now - v_session.last_resumed_at)))::INTEGER
  );

  UPDATE public.study_timer_sessions
  SET
    status = 'paused',
    last_resumed_at = NULL,
    accumulated_seconds = v_session.accumulated_seconds + v_delta
  WHERE id = p_session_id
  RETURNING *
  INTO v_session;

  RETURN NEXT v_session;
END;
$$;

ALTER FUNCTION public.pause_study_timer(UUID) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.pause_study_timer(UUID) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.pause_study_timer(UUID) TO authenticated;

CREATE OR REPLACE FUNCTION public.resume_study_timer(p_session_id UUID)
RETURNS SETOF public.study_timer_sessions
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_user_id UUID;
  v_now TIMESTAMPTZ := pg_catalog.now();
  v_session public.study_timer_sessions;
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

  IF p_session_id IS NULL THEN
    RAISE EXCEPTION 'session_id is required'
      USING ERRCODE = '22023';
  END IF;

  SELECT *
  INTO v_session
  FROM public.study_timer_sessions s
  WHERE s.id = p_session_id
    AND s.user_id = v_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Study timer session not found'
      USING ERRCODE = 'P0002';
  END IF;

  IF v_session.status <> 'paused' THEN
    RAISE EXCEPTION 'Only a paused timer session can be resumed'
      USING ERRCODE = '22023';
  END IF;

  UPDATE public.study_timer_sessions
  SET
    status = 'running',
    last_resumed_at = v_now
  WHERE id = p_session_id
  RETURNING *
  INTO v_session;

  RETURN NEXT v_session;
END;
$$;

ALTER FUNCTION public.resume_study_timer(UUID) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.resume_study_timer(UUID) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.resume_study_timer(UUID) TO authenticated;

CREATE OR REPLACE FUNCTION public.stop_study_timer(
  p_session_id UUID,
  p_mark_completed BOOLEAN DEFAULT false
)
RETURNS TABLE (
  session_id UUID,
  task_id UUID,
  session_status TEXT,
  accumulated_seconds INTEGER,
  added_minutes INTEGER,
  task_actual_duration_minutes INTEGER,
  task_status TEXT,
  ended_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_user_id UUID;
  v_now TIMESTAMPTZ := pg_catalog.now();
  v_session public.study_timer_sessions;
  v_delta INTEGER;
  v_total_seconds INTEGER;
  v_added_minutes INTEGER;
  v_task_actual INTEGER;
  v_task_status TEXT;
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

  IF p_session_id IS NULL THEN
    RAISE EXCEPTION 'session_id is required'
      USING ERRCODE = '22023';
  END IF;

  SELECT *
  INTO v_session
  FROM public.study_timer_sessions s
  WHERE s.id = p_session_id
    AND s.user_id = v_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Study timer session not found'
      USING ERRCODE = 'P0002';
  END IF;

  IF v_session.status = 'stopped' THEN
    RAISE EXCEPTION 'Timer session has already been stopped'
      USING ERRCODE = '22023';
  END IF;

  v_delta := CASE
    WHEN v_session.status = 'running' AND v_session.last_resumed_at IS NOT NULL
      THEN GREATEST(
        0,
        pg_catalog.floor(EXTRACT(EPOCH FROM (v_now - v_session.last_resumed_at)))::INTEGER
      )
    ELSE 0
  END;

  v_total_seconds := v_session.accumulated_seconds + v_delta;
  v_added_minutes := CASE
    WHEN v_total_seconds >= 30
      THEN GREATEST(1, pg_catalog.round(v_total_seconds / 60.0)::INTEGER)
    ELSE 0
  END;

  UPDATE public.study_timer_sessions
  SET
    status = 'stopped',
    last_resumed_at = NULL,
    accumulated_seconds = v_total_seconds,
    ended_at = v_now
  WHERE id = p_session_id;

  UPDATE public.study_tasks t
  SET
    actual_duration_minutes = LEAST(14400, t.actual_duration_minutes + v_added_minutes),
    status = CASE
      WHEN COALESCE(p_mark_completed, false) THEN 'completed'
      ELSE t.status
    END
  WHERE t.id = v_session.task_id
    AND t.user_id = v_user_id
  RETURNING t.actual_duration_minutes, t.status
  INTO v_task_actual, v_task_status;

  RETURN QUERY
  SELECT
    p_session_id,
    v_session.task_id,
    'stopped'::TEXT,
    v_total_seconds,
    v_added_minutes,
    v_task_actual,
    v_task_status,
    v_now;
END;
$$;

ALTER FUNCTION public.stop_study_timer(UUID, BOOLEAN) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.stop_study_timer(UUID, BOOLEAN) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.stop_study_timer(UUID, BOOLEAN) TO authenticated;
