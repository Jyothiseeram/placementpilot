-- Stage 1 follow-up: Explicit column-level SELECT grants for new topic/skill link columns on public.questions
-- Preserves the column-level revoke on questions.answer_explanation from 20261217120000.
GRANT SELECT (roadmap_item_id, canonical_skill_id)
  ON TABLE public.questions TO authenticated;
