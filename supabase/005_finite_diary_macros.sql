-- CANDIDATE ONLY. Do not run on production without separate authorization,
-- preflight, backup, and rehearsal. Does not rewrite any historical values.
-- Existing invalid values (if any) remain unchanged; the constraints apply to
-- new and changed rows. Validate constraints separately after approved data
-- review/correction. In particular, editing an already invalid row may fail.
-- Single-run migration: rerunning will fail on duplicate constraint names.
BEGIN;
ALTER TABLE public.food_logs
  ADD CONSTRAINT food_logs_protein_g_finite CHECK (protein_g IS NULL OR (protein_g >= 0 AND protein_g < 'Infinity'::numeric)) NOT VALID,
  ADD CONSTRAINT food_logs_carb_g_finite CHECK (carb_g IS NULL OR (carb_g >= 0 AND carb_g < 'Infinity'::numeric)) NOT VALID,
  ADD CONSTRAINT food_logs_fat_g_finite CHECK (fat_g IS NULL OR (fat_g >= 0 AND fat_g < 'Infinity'::numeric)) NOT VALID;
COMMIT;
