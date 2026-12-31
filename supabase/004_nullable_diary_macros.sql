-- CANDIDATE ONLY: R1.2. Requires separately approved backup, migration rehearsal,
-- schema/privilege verification and deployment. Existing values are unchanged.
BEGIN;
ALTER TABLE public.food_logs
  ALTER COLUMN protein_g DROP NOT NULL,
  ALTER COLUMN protein_g DROP DEFAULT,
  ALTER COLUMN carb_g DROP NOT NULL,
  ALTER COLUMN carb_g DROP DEFAULT,
  ALTER COLUMN fat_g DROP NOT NULL,
  ALTER COLUMN fat_g DROP DEFAULT;
-- Existing historical zero values intentionally are NOT inferred as unknown.
COMMIT;
-- Rollback to NOT NULL is not lossless once unknown values are logged.
-- Do not turn NULLs into zero. Freeze candidate writes, restore approved backup
-- only with separate authorization, or keep nullable columns for compatibility.
