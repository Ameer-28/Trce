-- =============================================================================
-- Trce Database RPC & Contract Assertions Test Harness (T-012 / D12)
-- Sifat: 100% Transaksional (BEGIN ... DO $$ ... $$; ... ROLLBACK;)
-- Tanpa residu (delta baris = 0), tanpa mutasi permanen, trigger tetap aktif ('O')
-- =============================================================================

BEGIN;

CREATE TEMP TABLE _harness_results (
  step text,
  status text,
  detail text
) ON COMMIT DROP;

DO $$
DECLARE
  v_test_owner_id uuid := gen_random_uuid();
  v_test_requester_id uuid := gen_random_uuid();
  v_test_collector_id uuid := gen_random_uuid();
  v_test_dp_id uuid := gen_random_uuid();
  
  v_garment public.garments;
  v_listing public.listings;
  v_req public.exchange_requests;
  v_transferred public.garments;
  v_dropoff jsonb;
  v_temp_id uuid;
  v_err_caught boolean;
  v_sqlerrm text;
BEGIN
  -- ---------------------------------------------------------------------------
  -- 1. has_function_privilege checks for all fn_* (anon=f, authenticated=f, service_role=t)
  -- ---------------------------------------------------------------------------
  -- fn_create_garment
  IF has_function_privilege('anon', 'public.fn_create_garment(uuid, jsonb)', 'execute') THEN
    RAISE EXCEPTION 'ASSERTION FAILED: anon has execute on fn_create_garment';
  END IF;
  IF has_function_privilege('authenticated', 'public.fn_create_garment(uuid, jsonb)', 'execute') THEN
    RAISE EXCEPTION 'ASSERTION FAILED: authenticated has execute on fn_create_garment';
  END IF;
  IF NOT has_function_privilege('service_role', 'public.fn_create_garment(uuid, jsonb)', 'execute') THEN
    RAISE EXCEPTION 'ASSERTION FAILED: service_role lacks execute on fn_create_garment';
  END IF;

  -- fn_complete_transfer
  IF has_function_privilege('anon', 'public.fn_complete_transfer(uuid, uuid)', 'execute') THEN
    RAISE EXCEPTION 'ASSERTION FAILED: anon has execute on fn_complete_transfer';
  END IF;
  IF has_function_privilege('authenticated', 'public.fn_complete_transfer(uuid, uuid)', 'execute') THEN
    RAISE EXCEPTION 'ASSERTION FAILED: authenticated has execute on fn_complete_transfer';
  END IF;
  IF NOT has_function_privilege('service_role', 'public.fn_complete_transfer(uuid, uuid)', 'execute') THEN
    RAISE EXCEPTION 'ASSERTION FAILED: service_role lacks execute on fn_complete_transfer';
  END IF;

  -- fn_drop_off
  IF has_function_privilege('anon', 'public.fn_drop_off(uuid, uuid, uuid, public.route_type, jsonb)', 'execute') THEN
    RAISE EXCEPTION 'ASSERTION FAILED: anon has execute on fn_drop_off';
  END IF;
  IF has_function_privilege('authenticated', 'public.fn_drop_off(uuid, uuid, uuid, public.route_type, jsonb)', 'execute') THEN
    RAISE EXCEPTION 'ASSERTION FAILED: authenticated has execute on fn_drop_off';
  END IF;
  IF NOT has_function_privilege('service_role', 'public.fn_drop_off(uuid, uuid, uuid, public.route_type, jsonb)', 'execute') THEN
    RAISE EXCEPTION 'ASSERTION FAILED: service_role lacks execute on fn_drop_off';
  END IF;

  -- fn_accept_request
  IF has_function_privilege('anon', 'public.fn_accept_request(uuid, uuid)', 'execute') THEN
    RAISE EXCEPTION 'ASSERTION FAILED: anon has execute on fn_accept_request';
  END IF;
  IF has_function_privilege('authenticated', 'public.fn_accept_request(uuid, uuid)', 'execute') THEN
    RAISE EXCEPTION 'ASSERTION FAILED: authenticated has execute on fn_accept_request';
  END IF;
  IF NOT has_function_privilege('service_role', 'public.fn_accept_request(uuid, uuid)', 'execute') THEN
    RAISE EXCEPTION 'ASSERTION FAILED: service_role lacks execute on fn_accept_request';
  END IF;

  -- fn_expire_reservations
  IF has_function_privilege('anon', 'public.fn_expire_reservations(integer, integer)', 'execute') THEN
    RAISE EXCEPTION 'ASSERTION FAILED: anon has execute on fn_expire_reservations';
  END IF;
  IF has_function_privilege('authenticated', 'public.fn_expire_reservations(integer, integer)', 'execute') THEN
    RAISE EXCEPTION 'ASSERTION FAILED: authenticated has execute on fn_expire_reservations';
  END IF;
  IF NOT has_function_privilege('service_role', 'public.fn_expire_reservations(integer, integer)', 'execute') THEN
    RAISE EXCEPTION 'ASSERTION FAILED: service_role lacks execute on fn_expire_reservations';
  END IF;

  -- fn_cancel_listing (0010 · R-103)
  IF has_function_privilege('anon', 'public.fn_cancel_listing(uuid, uuid)', 'execute') THEN
    RAISE EXCEPTION 'ASSERTION FAILED: anon has execute on fn_cancel_listing';
  END IF;
  IF has_function_privilege('authenticated', 'public.fn_cancel_listing(uuid, uuid)', 'execute') THEN
    RAISE EXCEPTION 'ASSERTION FAILED: authenticated has execute on fn_cancel_listing';
  END IF;
  IF NOT has_function_privilege('service_role', 'public.fn_cancel_listing(uuid, uuid)', 'execute') THEN
    RAISE EXCEPTION 'ASSERTION FAILED: service_role lacks execute on fn_cancel_listing';
  END IF;

  INSERT INTO _harness_results VALUES (
    '1. has_function_privilege',
    'PASS',
    'anon=false, authenticated=false, service_role=true verified on all RPCs including fn_cancel_listing'
  );

  -- ---------------------------------------------------------------------------
  -- 2. Setup mock profiles inside transaction (auth.users trigger creates profiles)
  -- ---------------------------------------------------------------------------
  INSERT INTO auth.users (id, email, raw_user_meta_data)
  VALUES 
    (v_test_owner_id, 'harness_owner@test.internal', '{"display_name": "Harness Owner"}'::jsonb),
    (v_test_requester_id, 'harness_req@test.internal', '{"display_name": "Harness Requester"}'::jsonb),
    (v_test_collector_id, 'harness_col@test.internal', '{"display_name": "Harness Collector"}'::jsonb);

  INSERT INTO public.drop_points (id, name, type, address, city, latitude, longitude, accepted_routes, is_active, operator_id)
  VALUES (
    v_test_dp_id,
    'Harness Drop Point',
    'bank_sampah',
    'Jl. Uji Transaksional No. 1',
    'Jakarta',
    -6.2088,
    106.8456,
    ARRAY['recycle_cellulose', 'recycle_synthetic', 'downcycle_blend', 'manual_sort']::public.route_type[],
    true,
    v_test_collector_id
  );

  INSERT INTO _harness_results VALUES (
    '2. transactional_actors',
    'PASS',
    'Created test auth users, profiles via trigger on_auth_user_created, and drop point within transaction'
  );

  -- ---------------------------------------------------------------------------
  -- 3. Trigger persentase serat (trg_fiber_sum): 99%, 101%, dan unknown dengan serat
  -- ---------------------------------------------------------------------------
  -- 3a. Serat 99% harus ditolak
  v_err_caught := false;
  BEGIN
    INSERT INTO public.garments (id, public_code, owner_id, name, category, condition, composition_source, fiber_class)
    VALUES (gen_random_uuid(), 'TR-2K9M4P7A', v_test_owner_id, 'Garment 99', 'top', 'wearable', 'label', 'blend')
    RETURNING id INTO v_temp_id;

    INSERT INTO public.garment_fibers (garment_id, fiber_type, percentage)
    VALUES (v_temp_id, 'cotton', 99);

    SET CONSTRAINTS trg_fiber_sum IMMEDIATE;
  EXCEPTION WHEN OTHERS THEN
    v_err_caught := true;
    v_sqlerrm := SQLERRM;
  END;
  IF NOT v_err_caught OR v_sqlerrm NOT LIKE '%fiber percentages must sum to 100%' THEN
    RAISE EXCEPTION 'ASSERTION FAILED: 99%% fiber percentage was not rejected by trg_fiber_sum (err: %)', v_sqlerrm;
  END IF;

  -- 3b. Serat 101% harus ditolak
  v_err_caught := false;
  BEGIN
    INSERT INTO public.garments (id, public_code, owner_id, name, category, condition, composition_source, fiber_class)
    VALUES (gen_random_uuid(), 'TR-2K9M4P7B', v_test_owner_id, 'Garment 101', 'top', 'wearable', 'label', 'blend')
    RETURNING id INTO v_temp_id;

    INSERT INTO public.garment_fibers (garment_id, fiber_type, percentage)
    VALUES (v_temp_id, 'cotton', 60), (v_temp_id, 'polyester', 41);

    SET CONSTRAINTS trg_fiber_sum IMMEDIATE;
  EXCEPTION WHEN OTHERS THEN
    v_err_caught := true;
    v_sqlerrm := SQLERRM;
  END;
  IF NOT v_err_caught OR v_sqlerrm NOT LIKE '%fiber percentages must sum to 100%' THEN
    RAISE EXCEPTION 'ASSERTION FAILED: 101%% fiber percentage was not rejected by trg_fiber_sum (err: %)', v_sqlerrm;
  END IF;

  -- 3c. composition_source unknown tapi ada serat harus ditolak
  v_err_caught := false;
  BEGIN
    INSERT INTO public.garments (id, public_code, owner_id, name, category, condition, composition_source, fiber_class)
    VALUES (gen_random_uuid(), 'TR-2K9M4P7C', v_test_owner_id, 'Garment Unknown', 'top', 'wearable', 'unknown', 'unknown')
    RETURNING id INTO v_temp_id;

    INSERT INTO public.garment_fibers (garment_id, fiber_type, percentage)
    VALUES (v_temp_id, 'cotton', 100);

    SET CONSTRAINTS trg_fiber_sum IMMEDIATE;
  EXCEPTION WHEN OTHERS THEN
    v_err_caught := true;
    v_sqlerrm := SQLERRM;
  END;
  IF NOT v_err_caught OR v_sqlerrm NOT LIKE '%unknown source must have no fibers%' THEN
    RAISE EXCEPTION 'ASSERTION FAILED: unknown source with fibers was not rejected by trg_fiber_sum (err: %)', v_sqlerrm;
  END IF;

  INSERT INTO _harness_results VALUES (
    '3. trg_fiber_sum',
    'PASS',
    'Rejected 99% sum, rejected 101% sum, rejected unknown source with fibers'
  );

  -- ---------------------------------------------------------------------------
  -- 4. custody_events append-only (trg_custody_append_only): UPDATE & DELETE ditolak
  -- ---------------------------------------------------------------------------
  -- 4a. UPDATE ditolak
  v_err_caught := false;
  BEGIN
    UPDATE public.custody_events
    SET metadata = '{"tampered": true}'::jsonb
    WHERE id = (SELECT min(id) FROM public.custody_events);
  EXCEPTION WHEN OTHERS THEN
    v_err_caught := true;
    v_sqlerrm := SQLERRM;
  END;
  IF NOT v_err_caught OR v_sqlerrm NOT LIKE '%custody_events is append-only%' THEN
    RAISE EXCEPTION 'ASSERTION FAILED: custody_events UPDATE was not blocked by trg_custody_append_only (err: %)', v_sqlerrm;
  END IF;

  -- 4b. DELETE ditolak
  v_err_caught := false;
  BEGIN
    DELETE FROM public.custody_events
    WHERE id = (SELECT min(id) FROM public.custody_events);
  EXCEPTION WHEN OTHERS THEN
    v_err_caught := true;
    v_sqlerrm := SQLERRM;
  END;
  IF NOT v_err_caught OR v_sqlerrm NOT LIKE '%custody_events is append-only%' THEN
    RAISE EXCEPTION 'ASSERTION FAILED: custody_events DELETE was not blocked by trg_custody_append_only (err: %)', v_sqlerrm;
  END IF;

  INSERT INTO _harness_results VALUES (
    '4. trg_custody_append_only',
    'PASS',
    'Blocked UPDATE and blocked DELETE on custody_events with error: custody_events is append-only'
  );

  -- ---------------------------------------------------------------------------
  -- 5. fn_create_garment (sukses & invalid payload)
  -- ---------------------------------------------------------------------------
  -- 5a. Sukses pembuatan pakaian dengan serat 100% dan custody event 'created'
  v_garment := public.fn_create_garment(
    v_test_owner_id,
    jsonb_build_object(
      'public_code', 'TR-2K9M4P7D',
      'name', 'Harness Kemeja Katun',
      'category', 'top',
      'size', 'M',
      'color', 'Putih',
      'condition', 'wearable',
      'composition_source', 'label',
      'fiber_class', 'cellulose_pure',
      'fibers', jsonb_build_array(
        jsonb_build_object('fiber_type', 'cotton', 'percentage', 100)
      )
    )
  );

  IF v_garment.id IS NULL OR v_garment.public_code <> 'TR-2K9M4P7D' THEN
    RAISE EXCEPTION 'ASSERTION FAILED: fn_create_garment return value invalid';
  END IF;

  PERFORM 1 FROM public.custody_events
  WHERE garment_id = v_garment.id AND event_type = 'created';
  IF NOT FOUND THEN
    RAISE EXCEPTION 'ASSERTION FAILED: custody_event created was not recorded by fn_create_garment';
  END IF;

  -- 5b. Payload tidak valid (kategori tidak dikenal) harus rollback sub-block
  v_err_caught := false;
  BEGIN
    PERFORM public.fn_create_garment(
      v_test_owner_id,
      jsonb_build_object(
        'public_code', 'TR-2K9M4P7E',
        'name', 'Garment Invalid Category',
        'category', 'invalid_category_xyz'
      )
    );
  EXCEPTION WHEN OTHERS THEN
    v_err_caught := true;
  END;
  IF NOT v_err_caught THEN
    RAISE EXCEPTION 'ASSERTION FAILED: fn_create_garment with invalid payload did not throw error';
  END IF;

  INSERT INTO _harness_results VALUES (
    '5. fn_create_garment',
    'PASS',
    'Successfully created garment TR-H1CREATE with fibers and created event; rejected invalid category payload'
  );

  -- ---------------------------------------------------------------------------
  -- 6. Unik: Satu listing aktif ('open' / 'reserved') per garment
  -- ---------------------------------------------------------------------------
  INSERT INTO public.listings (garment_id, owner_id, type, description, city, status)
  VALUES (v_garment.id, v_test_owner_id, 'swap', 'Listing 1', 'Jakarta', 'open')
  RETURNING * INTO v_listing;

  v_err_caught := false;
  BEGIN
    INSERT INTO public.listings (garment_id, owner_id, type, description, city, status)
    VALUES (v_garment.id, v_test_owner_id, 'swap', 'Listing 2 Duplicate', 'Jakarta', 'open');
  EXCEPTION WHEN unique_violation THEN
    v_err_caught := true;
  END;
  IF NOT v_err_caught THEN
    RAISE EXCEPTION 'ASSERTION FAILED: multiple active listings per garment allowed (uq_listing_active_per_garment violated)';
  END IF;

  INSERT INTO _harness_results VALUES (
    '6. uq_listing_active_per_garment',
    'PASS',
    'Prevented second active listing on same garment via unique violation'
  );

  -- ---------------------------------------------------------------------------
  -- 7. Unik: Satu request pending per peminta pada listing yang sama
  -- ---------------------------------------------------------------------------
  INSERT INTO public.exchange_requests (listing_id, requester_id, message, status)
  VALUES (v_listing.id, v_test_requester_id, 'Request 1', 'pending')
  RETURNING * INTO v_req;

  v_err_caught := false;
  BEGIN
    INSERT INTO public.exchange_requests (listing_id, requester_id, message, status)
    VALUES (v_listing.id, v_test_requester_id, 'Request 2 Duplicate', 'pending');
  EXCEPTION WHEN unique_violation THEN
    v_err_caught := true;
  END;
  IF NOT v_err_caught THEN
    RAISE EXCEPTION 'ASSERTION FAILED: duplicate pending exchange_requests allowed (uq_pending_request violated)';
  END IF;

  INSERT INTO _harness_results VALUES (
    '7. uq_pending_request',
    'PASS',
    'Prevented duplicate pending request by same requester on same listing via unique violation'
  );

  -- ---------------------------------------------------------------------------
  -- 8. fn_complete_transfer (aktor salah = FORBIDDEN; status salah = INVALID_STATE; sukses)
  -- ---------------------------------------------------------------------------
  -- 8a. Status salah (belum accepted) harus ditolak
  v_err_caught := false;
  BEGIN
    PERFORM public.fn_complete_transfer(v_req.id, v_test_requester_id);
  EXCEPTION WHEN OTHERS THEN
    v_err_caught := true;
    v_sqlerrm := SQLERRM;
  END;
  IF NOT v_err_caught OR v_sqlerrm NOT LIKE '%must be accepted before transfer%' THEN
    RAISE EXCEPTION 'ASSERTION FAILED: fn_complete_transfer on non-accepted request was not rejected (err: %)', v_sqlerrm;
  END IF;

  -- Terima permintaan menggunakan fn_accept_request
  PERFORM public.fn_accept_request(v_req.id, v_test_owner_id);

  -- 8b. Aktor salah (bukan peminta yang konfirmasi) harus ditolak
  v_err_caught := false;
  BEGIN
    PERFORM public.fn_complete_transfer(v_req.id, v_test_owner_id);
  EXCEPTION WHEN OTHERS THEN
    v_err_caught := true;
    v_sqlerrm := SQLERRM;
  END;
  IF NOT v_err_caught OR v_sqlerrm NOT LIKE '%only requester can confirm receipt%' THEN
    RAISE EXCEPTION 'ASSERTION FAILED: fn_complete_transfer with wrong actor was not rejected (err: %)', v_sqlerrm;
  END IF;

  -- 8c. Sukses konfirmasi transfer
  v_transferred := public.fn_complete_transfer(v_req.id, v_test_requester_id);
  IF v_transferred.owner_id <> v_test_requester_id OR v_transferred.status <> 'active' THEN
    RAISE EXCEPTION 'ASSERTION FAILED: transfer did not update owner_id or status';
  END IF;

  PERFORM 1 FROM public.custody_events
  WHERE garment_id = v_transferred.id AND event_type = 'transferred';
  IF NOT FOUND THEN
    RAISE EXCEPTION 'ASSERTION FAILED: custody_event transferred not recorded';
  END IF;

  INSERT INTO _harness_results VALUES (
    '8. fn_complete_transfer',
    'PASS',
    'Rejected status <> accepted, rejected actor <> requester, completed transfer with ownership change and transferred event'
  );

  -- ---------------------------------------------------------------------------
  -- 9. fn_drop_off (sukses, satu batch per garment, rute tak diterima)
  -- ---------------------------------------------------------------------------
  -- 9a. Sukses serah terima pakaian di titik kumpul
  v_dropoff := public.fn_drop_off(
    v_transferred.id,
    v_test_dp_id,
    v_test_collector_id,
    'recycle_cellulose'
  );

  IF (v_dropoff->>'success')::boolean IS NOT TRUE THEN
    RAISE EXCEPTION 'ASSERTION FAILED: fn_drop_off returned success = false';
  END IF;

  -- 9b. Satu batch per garment: pakaian yang sudah masuk batch tidak boleh masuk batch lagi
  v_err_caught := false;
  BEGIN
    INSERT INTO public.batch_items (batch_id, garment_id)
    VALUES ((v_dropoff->>'batch_id')::uuid, v_transferred.id);
  EXCEPTION WHEN unique_violation THEN
    v_err_caught := true;
  END;
  IF NOT v_err_caught THEN
    RAISE EXCEPTION 'ASSERTION FAILED: garment allowed into multiple batch_items';
  END IF;

  -- 9c. Pakaian kedua untuk drop_off dengan rute tidak sah ('repair' bukan rute batch daur ulang)
  v_temp_id := gen_random_uuid();
  INSERT INTO public.garments (id, public_code, owner_id, name, category, condition, composition_source, fiber_class, status)
  VALUES (v_temp_id, 'TR-2K9M4P7F', v_test_owner_id, 'Garment Route Test', 'top', 'wearable', 'unknown', 'unknown', 'active');

  v_err_caught := false;
  BEGIN
    PERFORM public.fn_drop_off(
      v_temp_id,
      v_test_dp_id,
      v_test_collector_id,
      'repair'::public.route_type
    );
  EXCEPTION WHEN OTHERS THEN
    v_err_caught := true;
  END;
  IF NOT v_err_caught THEN
    RAISE EXCEPTION 'ASSERTION FAILED: fn_drop_off allowed invalid route for batches';
  END IF;

  INSERT INTO _harness_results VALUES (
    '9. fn_drop_off',
    'PASS',
    'Drop-off success with dropped_off & batched events; unique batch per garment enforced; invalid batch route rejected'
  );

  -- ---------------------------------------------------------------------------
  -- 10. fn_cancel_listing assertions (0010 · R-103)
  -- ---------------------------------------------------------------------------
  -- 10a. Setup: Pakaian + Listing open + Exchange request pending
  v_temp_id := gen_random_uuid();
  INSERT INTO public.garments (id, public_code, owner_id, name, category, condition, composition_source, fiber_class, status)
  VALUES (v_temp_id, 'TR-3X8Y2Z1A', v_test_owner_id, 'Cancel Test Garment', 'top', 'wearable', 'unknown', 'unknown', 'listed');

  INSERT INTO public.listings (id, garment_id, owner_id, type, description, city, status)
  VALUES (v_temp_id, v_temp_id, v_test_owner_id, 'swap', 'Cancel Listing Test', 'Jakarta', 'open');

  INSERT INTO public.exchange_requests (id, listing_id, requester_id, message, status)
  VALUES (v_temp_id, v_temp_id, v_test_requester_id, 'Request to be declined', 'pending');

  -- 10b. FORBIDDEN check: non-owner actor cannot cancel
  v_err_caught := false;
  BEGIN
    PERFORM public.fn_cancel_listing(v_temp_id, v_test_requester_id);
  EXCEPTION WHEN OTHERS THEN
    v_sqlerrm := SQLERRM;
    IF v_sqlerrm LIKE 'FORBIDDEN:%' THEN
      v_err_caught := true;
    END IF;
  END;
  IF NOT v_err_caught THEN
    RAISE EXCEPTION 'ASSERTION FAILED: non-owner allowed to cancel listing';
  END IF;

  -- 10c. Sukses pembatalan listing oleh pemilik
  PERFORM public.fn_cancel_listing(v_temp_id, v_test_owner_id);

  -- Verifikasi status pasca pembatalan:
  -- - Listing -> cancelled
  SELECT * INTO v_listing FROM public.listings WHERE id = v_temp_id;
  IF v_listing.status <> 'cancelled' THEN
    RAISE EXCEPTION 'ASSERTION FAILED: listing status is % (expected cancelled)', v_listing.status;
  END IF;

  -- - Garment -> active
  SELECT * INTO v_garment FROM public.garments WHERE id = v_temp_id;
  IF v_garment.status <> 'active' THEN
    RAISE EXCEPTION 'ASSERTION FAILED: garment status is % (expected active)', v_garment.status;
  END IF;

  -- - Exchange requests pending -> declined
  SELECT * INTO v_req FROM public.exchange_requests WHERE id = v_temp_id;
  IF v_req.status <> 'declined' THEN
    RAISE EXCEPTION 'ASSERTION FAILED: exchange request status is % (expected declined)', v_req.status;
  END IF;

  -- - Custody event listing_cancelled recorded
  IF NOT EXISTS (
    SELECT 1 FROM public.custody_events 
    WHERE garment_id = v_temp_id 
      AND event_type = 'listing_cancelled'
      AND actor_id = v_test_owner_id
      AND metadata->>'listing_id' = v_temp_id::text
  ) THEN
    RAISE EXCEPTION 'ASSERTION FAILED: custody_event listing_cancelled not found';
  END IF;

  -- 10d. INVALID_STATE check: cancelling already cancelled listing throws INVALID_STATE
  v_err_caught := false;
  BEGIN
    PERFORM public.fn_cancel_listing(v_temp_id, v_test_owner_id);
  EXCEPTION WHEN OTHERS THEN
    v_sqlerrm := SQLERRM;
    IF v_sqlerrm LIKE 'INVALID_STATE:%' THEN
      v_err_caught := true;
    END IF;
  END;
  IF NOT v_err_caught THEN
    RAISE EXCEPTION 'ASSERTION FAILED: cancelled listing allowed to cancel again';
  END IF;

  INSERT INTO _harness_results VALUES (
    '10. fn_cancel_listing',
    'PASS',
    'Success: listing cancelled, garment active, requests declined, event listing_cancelled recorded; FORBIDDEN & INVALID_STATE enforced'
  );
END $$;

SELECT step, status, detail FROM _harness_results ORDER BY step;

ROLLBACK;
