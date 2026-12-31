-- LOCAL DRAFT ONLY — never apply to hosted/production without separate approval.
-- Synthetic quota proof: bounded calls within each UTC day, atomic check+insert,
-- strict replay rejection. Purge metadata at 48h on reserve or explicit cleanup;
-- idle wall-clock retention requires a separately approved scheduler.
-- No image, text, diary result, credentials, or live provider data in this table.
BEGIN;
CREATE TABLE public.r13_scan_reservations (
  owner_id uuid NOT NULL,
  operation_id uuid NOT NULL,
  scan_mode text NOT NULL CHECK (scan_mode IN ('meal','label')),
  request_digest text NOT NULL CHECK (request_digest ~ '^[0-9a-f]{64}$'),
  reserved_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  utc_day date NOT NULL,
  PRIMARY KEY (owner_id,operation_id)
);
CREATE INDEX r13_scan_reservations_day_owner ON public.r13_scan_reservations(utc_day,owner_id);
ALTER TABLE public.r13_scan_reservations ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.r13_scan_reservations FROM PUBLIC, anon, authenticated, service_role;

CREATE FUNCTION public.reserve_r13_synthetic_scan(
  p_owner uuid,p_operation uuid,p_mode text,p_digest text,
  p_provider text,p_verified boolean,p_marginal_cost numeric
) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER
SET search_path=pg_catalog,public
AS $$
DECLARE
  v_now timestamptz;
  v_day date;
  prior public.r13_scan_reservations%ROWTYPE;
BEGIN
  IF p_owner IS NULL OR p_operation IS NULL OR p_mode IS NULL OR p_mode NOT IN ('meal','label') OR
     p_digest IS NULL OR p_digest !~ '^[0-9a-f]{64}$' OR
     p_provider IS DISTINCT FROM 'synthetic-fixture-v1' OR
     p_verified IS DISTINCT FROM true OR p_marginal_cost IS DISTINCT FROM 0::numeric
  THEN RETURN 'cost-unverified'; END IF;
  -- READ COMMITTED is required for a fresh snapshot after lock acquisition.
  -- Higher isolation may reuse a stale snapshot from before taking the lock.
  IF current_setting('transaction_isolation') <> 'read committed' THEN RETURN 'quota-unavailable'; END IF;
  -- All callers serialize under one transaction-scoped lock. No refunds or
  -- quota bypass on same-op replay, including conflict or UTC rollover.
  PERFORM pg_advisory_xact_lock(138031, 13);
  v_now := clock_timestamp();
  v_day := (v_now AT TIME ZONE 'UTC')::date;
  DELETE FROM public.r13_scan_reservations WHERE reserved_at <= v_now - interval '48 hours';
  SELECT * INTO prior FROM public.r13_scan_reservations
    WHERE owner_id=p_owner AND operation_id=p_operation;
  IF FOUND THEN
    IF prior.scan_mode=p_mode AND prior.request_digest=p_digest THEN RETURN 'replay'; END IF;
    RETURN 'conflict';
  END IF;
  IF (SELECT count(*) FROM public.r13_scan_reservations WHERE utc_day=v_day)>=10 OR
     (SELECT count(*) FROM public.r13_scan_reservations WHERE utc_day=v_day AND owner_id=p_owner)>=3
  THEN RETURN 'quota'; END IF;
  INSERT INTO public.r13_scan_reservations(owner_id,operation_id,scan_mode,request_digest,reserved_at,utc_day)
    VALUES (p_owner,p_operation,p_mode,p_digest,v_now,v_day);
  RETURN 'reserved';
END $$;
REVOKE ALL ON FUNCTION public.reserve_r13_synthetic_scan(uuid,uuid,text,text,text,boolean,numeric) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reserve_r13_synthetic_scan(uuid,uuid,text,text,text,boolean,numeric) TO service_role;

-- Explicit retention job entrypoint only. Scheduler is not configured and no
-- automatic production cleanup is authorized. On-demand reservations also purge.
CREATE FUNCTION public.purge_r13_synthetic_reservations() RETURNS bigint
LANGUAGE plpgsql SECURITY DEFINER
SET search_path=pg_catalog,public AS $$
DECLARE n bigint;
BEGIN
  PERFORM pg_advisory_xact_lock(138031,13);
  DELETE FROM public.r13_scan_reservations WHERE reserved_at <= clock_timestamp() - interval '48 hours';
  GET DIAGNOSTICS n=ROW_COUNT;
  RETURN n;
END $$;
REVOKE ALL ON FUNCTION public.purge_r13_synthetic_reservations() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.purge_r13_synthetic_reservations() TO service_role;
COMMIT;
