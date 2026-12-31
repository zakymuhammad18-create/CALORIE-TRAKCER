-- CANDIDATE ONLY. Do not run on production without separate authorization,
-- role/grant audit, backup, and rehearsal. Preserve all existing community rows.
-- Server-side hold; the normal browser client must not be able to bypass
-- the application hold through direct authenticated read/insert/delete.
BEGIN;
ALTER TABLE public.community_foods ENABLE ROW LEVEL SECURITY;
REVOKE ALL PRIVILEGES ON TABLE public.community_foods FROM PUBLIC, anon, authenticated;
DROP POLICY IF EXISTS community_read ON public.community_foods;
DROP POLICY IF EXISTS community_insert ON public.community_foods;
DROP POLICY IF EXISTS community_delete ON public.community_foods;
COMMIT;
-- Reopening requires approved moderation workflow, grant and policy review.
