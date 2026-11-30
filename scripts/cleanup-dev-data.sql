-- =============================================================================
-- Skrip Pembersihan Data Uji DEV (scripts/cleanup-dev-data.sql)
-- Izin Eksekusi: APPROVE-CLEANUP-EXEC
-- Database: Sandbox DEV (<dev-sandbox-ref>)
-- =============================================================================

DO $$
DECLARE
  v_non_zz_affected int;
BEGIN
  -- 1. Pre-flight checks: pastikan hanya data zz_test_ yang terpengaruh
  SELECT count(*) INTO v_non_zz_affected
  FROM public.garments
  WHERE starts_with(name, 'zz_test_') IS FALSE
    AND id IN (
      SELECT garment_id FROM public.custody_events WHERE garment_id IN (SELECT id FROM public.garments WHERE starts_with(name, 'zz_test_'))
    );
  IF v_non_zz_affected > 0 THEN
    RAISE EXCEPTION 'ABORT: Data non-zz_test_ terdeteksi dalam cakupan!';
  END IF;

  -- 2. Nonaktifkan trigger append-only sementara
  EXECUTE 'ALTER TABLE public.custody_events DISABLE TRIGGER trg_custody_append_only';

  -- 3. Hapus data sesuai urutan Foreign Key:
  -- 3a. batch_items (merujuk ke batches dan garments)
  DELETE FROM public.batch_items
  WHERE batch_id IN (
    SELECT id FROM public.batches WHERE drop_point_id IN (SELECT id FROM public.drop_points WHERE starts_with(name, 'zz_test_'))
  ) OR garment_id IN (
    SELECT id FROM public.garments WHERE starts_with(name, 'zz_test_')
  );

  -- 3b. exchange_requests (merujuk ke listings)
  DELETE FROM public.exchange_requests
  WHERE starts_with(message, 'zz_test_')
     OR listing_id IN (
       SELECT id FROM public.listings 
       WHERE starts_with(description, 'zz_test_')
          OR garment_id IN (SELECT id FROM public.garments WHERE starts_with(name, 'zz_test_'))
     );

  -- 3c. listings (merujuk ke garments)
  DELETE FROM public.listings
  WHERE starts_with(description, 'zz_test_')
     OR garment_id IN (
       SELECT id FROM public.garments WHERE starts_with(name, 'zz_test_')
     );

  -- 3d. handover_intents (merujuk ke garments dan drop_points)
  DELETE FROM public.handover_intents
  WHERE garment_id IN (
    SELECT id FROM public.garments WHERE starts_with(name, 'zz_test_')
  );

  -- 3e. custody_events (merujuk ke garments, batches, dan drop_points - wajib dihapus sebelum batches)
  DELETE FROM public.custody_events
  WHERE garment_id IN (
    SELECT id FROM public.garments WHERE starts_with(name, 'zz_test_')
  ) OR batch_id IN (
    SELECT id FROM public.batches WHERE drop_point_id IN (SELECT id FROM public.drop_points WHERE starts_with(name, 'zz_test_'))
  ) OR drop_point_id IN (
    SELECT id FROM public.drop_points WHERE starts_with(name, 'zz_test_')
  );

  -- 3f. batches (merujuk ke drop_points)
  DELETE FROM public.batches
  WHERE drop_point_id IN (
    SELECT id FROM public.drop_points WHERE starts_with(name, 'zz_test_')
  );

  -- 3g. garment_fibers (merujuk ke garments)
  DELETE FROM public.garment_fibers
  WHERE garment_id IN (
    SELECT id FROM public.garments WHERE starts_with(name, 'zz_test_')
  );

  -- 3h. garments
  DELETE FROM public.garments
  WHERE starts_with(name, 'zz_test_');

  -- 3i. drop_points
  DELETE FROM public.drop_points
  WHERE starts_with(name, 'zz_test_');

  -- 4. Aktifkan kembali trigger append-only custody_events
  EXECUTE 'ALTER TABLE public.custody_events ENABLE TRIGGER trg_custody_append_only';
END $$;
