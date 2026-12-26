-- Phase: Company Applications deduplication, safe child consolidation, and concurrency-safe uniqueness
-- Preserves all historical migrations and RLS policies.

DO $$
DECLARE
  dup_group RECORD;
  keeper_id UUID;
  dup_id UUID;
BEGIN
  FOR dup_group IN
    SELECT
      user_id,
      lower(btrim(regexp_replace(company_name, '\s+', ' ', 'g'))) AS norm_company,
      lower(btrim(regexp_replace(job_role, '\s+', ' ', 'g'))) AS norm_role,
      COALESCE(employment_type, '') AS norm_emp,
      COALESCE(lower(btrim(regexp_replace(job_location, '\s+', ' ', 'g'))), '') AS norm_loc
    FROM public.company_applications
    GROUP BY 1, 2, 3, 4, 5
    HAVING count(*) > 1
  LOOP
    -- Rank duplicate candidates by completeness score and recency so the richest record survives
    SELECT ca.id
    INTO keeper_id
    FROM public.company_applications ca
    WHERE ca.user_id = dup_group.user_id
      AND lower(btrim(regexp_replace(ca.company_name, '\s+', ' ', 'g'))) = dup_group.norm_company
      AND lower(btrim(regexp_replace(ca.job_role, '\s+', ' ', 'g'))) = dup_group.norm_role
      AND COALESCE(ca.employment_type, '') = dup_group.norm_emp
      AND COALESCE(lower(btrim(regexp_replace(ca.job_location, '\s+', ' ', 'g'))), '') = dup_group.norm_loc
    ORDER BY
      (CASE WHEN ca.analysis_status = 'analyzed' THEN 100 ELSE 0 END)
      + (SELECT count(*) FROM public.application_skills s WHERE s.application_id = ca.id) * 10
      + (SELECT count(*) FROM public.application_rounds r WHERE r.application_id = ca.id) * 5
      + (SELECT count(*) FROM public.application_roadmap_topics t WHERE t.application_id = ca.id AND t.is_completed) * 5
      + (CASE WHEN char_length(coalesce(ca.role_overview, '')) > 0 THEN 5 ELSE 0 END)
      + LEAST(char_length(coalesce(ca.job_description, '')), 5000) / 1000 DESC,
      ca.updated_at DESC,
      ca.created_at ASC
    LIMIT 1;

    FOR dup_id IN
      SELECT ca.id
      FROM public.company_applications ca
      WHERE ca.user_id = dup_group.user_id
        AND lower(btrim(regexp_replace(ca.company_name, '\s+', ' ', 'g'))) = dup_group.norm_company
        AND lower(btrim(regexp_replace(ca.job_role, '\s+', ' ', 'g'))) = dup_group.norm_role
        AND COALESCE(ca.employment_type, '') = dup_group.norm_emp
        AND COALESCE(lower(btrim(regexp_replace(ca.job_location, '\s+', ' ', 'g'))), '') = dup_group.norm_loc
        AND ca.id <> keeper_id
    LOOP
      -- Transfer any non-conflicting skills onto the keeper before deleting the duplicate row
      INSERT INTO public.application_skills (
        application_id,
        canonical_skill_id,
        skill_name,
        category,
        requirement_type,
        priority,
        description,
        technical_competencies,
        source
      )
      SELECT
        keeper_id,
        s.canonical_skill_id,
        s.skill_name,
        s.category,
        s.requirement_type,
        s.priority,
        s.description,
        s.technical_competencies,
        s.source
      FROM public.application_skills s
      WHERE s.application_id = dup_id
        AND NOT EXISTS (
          SELECT 1
          FROM public.application_skills ks
          WHERE ks.application_id = keeper_id
            AND lower(btrim(ks.skill_name)) = lower(btrim(s.skill_name))
        );

      -- Preserve missing metadata on keeper if duplicate had non-empty optional fields
      UPDATE public.company_applications k
      SET
        company_website = COALESCE(k.company_website, d.company_website),
        company_logo_url = COALESCE(k.company_logo_url, d.company_logo_url),
        application_url = COALESCE(k.application_url, d.application_url),
        application_deadline = COALESCE(k.application_deadline, d.application_deadline),
        job_description = CASE
          WHEN char_length(coalesce(k.job_description, '')) = 0 THEN coalesce(d.job_description, '')
          ELSE k.job_description
        END
      FROM public.company_applications d
      WHERE k.id = keeper_id AND d.id = dup_id;

      DELETE FROM public.company_applications WHERE id = dup_id;
    END LOOP;
  END LOOP;
END
$$;

-- Concurrency-safe unique index preventing duplicate company + role + type + location per student
CREATE UNIQUE INDEX IF NOT EXISTS uq_company_applications_user_identity
ON public.company_applications (
  user_id,
  lower(btrim(regexp_replace(company_name, '\s+', ' ', 'g'))),
  lower(btrim(regexp_replace(job_role, '\s+', ' ', 'g'))),
  COALESCE(employment_type, ''),
  COALESCE(lower(btrim(regexp_replace(job_location, '\s+', ' ', 'g'))), '')
);
