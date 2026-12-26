-- Explicitly lock down table and trigger function privileges on dsa_problem_progress for anon/PUBLIC

BEGIN;

REVOKE ALL ON FUNCTION public.sync_dsa_problem_progress_timestamps() FROM PUBLIC, anon, authenticated;

REVOKE ALL ON TABLE public.dsa_problem_progress FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.dsa_problem_progress TO authenticated;
GRANT ALL ON TABLE public.dsa_problem_progress TO service_role;

COMMIT;
