-- =============================================================================
-- Migrasi 0010: Pembatalan Listing Atomik (fn_cancel_listing)
-- Status: APPROVE-0010-BERSYARAT
-- 
-- 1. Menyediakan fungsi atomik fn_cancel_listing untuk membatalkan listing open,
--    menolak seluruh exchange_requests pending (D13 = A), mengembalikan status
--    garment ke active, dan mencatat custody event listing_cancelled dalam
--    satu transaksi atomik dengan urutan kunci global (listings -> garments -> requests).
-- 2. Error prefixes: NOT_FOUND:, FORBIDDEN:, INVALID_STATE: (standar 0006/0009).
-- 3. Catatan K1: fn_complete_transfer TIDAK ditulis ulang karena status guard
--    saling eksklusif (lihat docs/lock-order.md).
-- =============================================================================

CREATE OR REPLACE FUNCTION public.fn_cancel_listing(
  p_listing_id uuid,
  p_actor uuid
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_listing public.listings;
  v_garment public.garments;
BEGIN
  -- Hierarki Kunci Global: (1) listings -> (2) garments -> (3) exchange_requests (ORDER BY id)

  -- 1. Kunci LISTING terlebih dahulu
  SELECT * INTO v_listing
  FROM public.listings
  WHERE id = p_listing_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'NOT_FOUND: listing % not found', p_listing_id;
  END IF;

  -- Validasi kepemilikan
  IF v_listing.owner_id <> p_actor THEN
    RAISE EXCEPTION 'FORBIDDEN: only owner can cancel listing';
  END IF;

  -- Re-validasi status setelah lock
  IF v_listing.status <> 'open' THEN
    RAISE EXCEPTION 'INVALID_STATE: listing status must be open to cancel (current: %)', v_listing.status;
  END IF;

  -- 2. Kunci GARMENT kedua
  SELECT * INTO v_garment
  FROM public.garments
  WHERE id = v_listing.garment_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'NOT_FOUND: garment % not found', v_listing.garment_id;
  END IF;

  -- 3. Kunci seluruh exchange_requests pada listing ini secara leksikografis (D13 = A)
  PERFORM 1
  FROM public.exchange_requests
  WHERE listing_id = v_listing.id
  ORDER BY id
  FOR UPDATE;

  -- 4. Tolak seluruh permintaan pertukaran yang masih pending (D13 = A)
  UPDATE public.exchange_requests
  SET
    status = 'declined',
    resolved_at = now()
  WHERE listing_id = v_listing.id
    AND status = 'pending';

  -- 5. Update status listing -> cancelled
  UPDATE public.listings
  SET
    status = 'cancelled',
    updated_at = now()
  WHERE id = v_listing.id;

  -- 6. Kembalikan status garment -> active
  UPDATE public.garments
  SET
    status = 'active',
    updated_at = now()
  WHERE id = v_garment.id;

  -- 7. Catat custody event listing_cancelled (identik dengan TS metadata: { listing_id })
  INSERT INTO public.custody_events (
    garment_id,
    event_type,
    actor_id,
    metadata
  ) VALUES (
    v_garment.id,
    'listing_cancelled',
    p_actor,
    jsonb_build_object('listing_id', v_listing.id)
  );
END $function$;

revoke all on function public.fn_cancel_listing(uuid, uuid) from public, anon, authenticated;
grant execute on function public.fn_cancel_listing(uuid, uuid) to service_role;

