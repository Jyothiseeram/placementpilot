-- Forward fix: COALESCE is a SQL syntactic expression in PostgreSQL rather than a pg_catalog function.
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

  v_supplied_count := COALESCE(pg_catalog.array_length(p_round_ids, 1), 0);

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
