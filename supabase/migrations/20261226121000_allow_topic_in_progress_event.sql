-- Phase A Stabilization: Allow 'topic_in_progress' in roadmap_progress_events.event_type
-- Additive forward-only migration preserving all existing data, RLS policies, and grants.

BEGIN;

DO $$
DECLARE
  v_conname TEXT;
BEGIN
  FOR v_conname IN
    SELECT c.conname
    FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    JOIN pg_namespace n ON n.oid = t.relnamespace
    WHERE n.nspname = 'public'
      AND t.relname = 'roadmap_progress_events'
      AND c.contype = 'c'
      AND pg_get_constraintdef(c.oid) ILIKE '%event_type%'
  LOOP
    EXECUTE format(
      'ALTER TABLE public.roadmap_progress_events DROP CONSTRAINT %I',
      v_conname
    );
  END LOOP;
END $$;

ALTER TABLE public.roadmap_progress_events
  ADD CONSTRAINT chk_roadmap_progress_events_event_type CHECK (
    event_type IN (
      'topic_completed',
      'topic_in_progress',
      'topic_reopened',
      'topic_revised',
      'global_sync',
      'roadmap_generated',
      'roadmap_regenerated',
      'status_updated'
    )
  );

COMMIT;
