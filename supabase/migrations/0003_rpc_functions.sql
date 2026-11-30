-- ===== Constraint Trigger Jumlah Persentase Serat (100% atau 0 bila unknown) =====
create or replace function public.fn_assert_fiber_sum()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_id uuid := coalesce(new.garment_id, old.garment_id);
  v_src public.composition_source;
  v_sum int;
begin
  select composition_source into v_src from public.garments where id = v_id;
  select coalesce(sum(percentage), 0) into v_sum from public.garment_fibers where garment_id = v_id;

  if v_src = 'unknown' and v_sum <> 0 then
    raise exception 'unknown source must have no fibers (got %)', v_sum;
  end if;

  if v_src is not null and v_src <> 'unknown' and v_sum <> 100 then
    raise exception 'fiber percentages must sum to 100 (got %)', v_sum;
  end if;

  return null;
end $$;

drop trigger if exists trg_fiber_sum on public.garment_fibers;
create constraint trigger trg_fiber_sum
  after insert or update or delete on public.garment_fibers
  deferrable initially deferred
  for each row execute function public.fn_assert_fiber_sum();

-- ===== RPC 1: fn_create_garment =====
create or replace function public.fn_create_garment(
  p_owner uuid,
  p_payload jsonb
)
returns public.garments
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_garment public.garments;
  v_fiber jsonb;
begin
  -- 1. Insert ke tabel garments
  insert into public.garments (
    public_code,
    owner_id,
    name,
    category,
    size,
    color,
    condition,
    composition_source,
    fiber_class,
    note
  ) values (
    p_payload->>'public_code',
    p_owner,
    p_payload->>'name',
    (p_payload->>'category')::public.garment_category,
    nullif(trim(p_payload->>'size'), ''),
    nullif(trim(p_payload->>'color'), ''),
    (p_payload->>'condition')::public.garment_condition,
    (p_payload->>'composition_source')::public.composition_source,
    (p_payload->>'fiber_class')::public.fiber_class,
    nullif(trim(p_payload->>'note'), '')
  ) returning * into v_garment;

  -- 2. Insert ke tabel garment_fibers bila ada
  if p_payload ? 'fibers' and jsonb_array_length(p_payload->'fibers') > 0 then
    for v_fiber in select * from jsonb_array_elements(p_payload->'fibers')
    loop
      insert into public.garment_fibers (
        garment_id,
        fiber_type,
        percentage
      ) values (
        v_garment.id,
        (v_fiber->>'fiber_type')::public.fiber_type,
        (v_fiber->>'percentage')::smallint
      );
    end loop;
  end if;

  -- 3. Catat custody event created
  insert into public.custody_events (
    garment_id,
    event_type,
    actor_id,
    from_owner_id,
    to_owner_id,
    metadata
  ) values (
    v_garment.id,
    'created',
    p_owner,
    null,
    p_owner,
    jsonb_build_object(
      'condition', v_garment.condition,
      'composition_source', v_garment.composition_source,
      'fiber_class', v_garment.fiber_class
    )
  );

  return v_garment;
end $$;

-- ===== RPC 2: fn_complete_transfer =====
create or replace function public.fn_complete_transfer(
  p_request_id uuid,
  p_actor uuid
)
returns public.garments
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_req public.exchange_requests;
  v_listing public.listings;
  v_garment public.garments;
begin
  -- 1. Ambil & kunci permintaan
  select * into v_req
  from public.exchange_requests
  where id = p_request_id
  for update;

  if not found then
    raise exception 'exchange request % not found', p_request_id;
  end if;

  if v_req.status <> 'accepted' then
    raise exception 'request must be accepted before transfer (current: %)', v_req.status;
  end if;

  if v_req.requester_id <> p_actor then
    raise exception 'only requester can confirm receipt';
  end if;

  -- 2. Ambil & kunci listing
  select * into v_listing
  from public.listings
  where id = v_req.listing_id
  for update;

  -- 3. Update kepemilikan pakaian
  update public.garments
  set
    owner_id = v_req.requester_id,
    status = 'active',
    updated_at = now()
  where id = v_listing.garment_id
  returning * into v_garment;

  -- 4. Update status listing dan request
  update public.listings
  set
    status = 'completed',
    updated_at = now()
  where id = v_listing.id;

  update public.exchange_requests
  set
    status = 'completed',
    resolved_at = now()
  where id = v_req.id;

  -- 5. Catat custody event transferred
  insert into public.custody_events (
    garment_id,
    event_type,
    actor_id,
    from_owner_id,
    to_owner_id,
    metadata
  ) values (
    v_garment.id,
    'transferred',
    p_actor,
    v_listing.owner_id,
    v_req.requester_id,
    jsonb_build_object('listing_id', v_listing.id, 'request_id', v_req.id)
  );

  return v_garment;
end $$;

-- ===== RPC 3: fn_drop_off =====
create or replace function public.fn_drop_off(
  p_garment_id uuid,
  p_drop_point_id uuid,
  p_collector uuid,
  p_route public.route_type,
  p_verified jsonb default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_garment public.garments;
  v_batch_id uuid;
  v_fiber jsonb;
begin
  -- 1. Ambil & kunci garment
  select * into v_garment
  from public.garments
  where id = p_garment_id
  for update;

  if not found then
    raise exception 'garment % not found', p_garment_id;
  end if;

  if v_garment.status not in ('active', 'listed') then
    raise exception 'garment status must be active or listed (current: %)', v_garment.status;
  end if;

  -- 2. Jika ada data verifikasi komposisi dari collector
  if p_verified is not null and p_verified ? 'fibers' then
    delete from public.garment_fibers where garment_id = p_garment_id;

    for v_fiber in select * from jsonb_array_elements(p_verified->'fibers')
    loop
      insert into public.garment_fibers (
        garment_id,
        fiber_type,
        percentage
      ) values (
        p_garment_id,
        (v_fiber->>'fiber_type')::public.fiber_type,
        (v_fiber->>'percentage')::smallint
      );
    end loop;

    update public.garments
    set
      fiber_class = (p_verified->>'fiber_class')::public.fiber_class,
      composition_source = coalesce((p_verified->>'composition_source')::public.composition_source, composition_source),
      verified_at = now(),
      verified_by = p_collector,
      updated_at = now()
    where id = p_garment_id
    returning * into v_garment;

    insert into public.custody_events (
      garment_id,
      event_type,
      actor_id,
      drop_point_id,
      metadata
    ) values (
      p_garment_id,
      'composition_verified',
      p_collector,
      p_drop_point_id,
      p_verified
    );
  end if;

  -- 3. Cari atau buat batch open untuk drop point & route ini
  insert into public.batches (
    drop_point_id,
    route,
    created_by
  ) values (
    p_drop_point_id,
    p_route,
    p_collector
  )
  on conflict (drop_point_id, route) where status = 'open'
  do nothing;

  select id into v_batch_id
  from public.batches
  where drop_point_id = p_drop_point_id
    and route = p_route
    and status = 'open';

  -- 4. Masukkan garment ke batch_items
  insert into public.batch_items (
    batch_id,
    garment_id
  ) values (
    v_batch_id,
    p_garment_id
  );

  -- 5. Update status garment
  update public.garments
  set
    status = 'at_drop_point',
    updated_at = now()
  where id = p_garment_id;

  -- 6. Catat custody event dropped_off & batched
  insert into public.custody_events (
    garment_id,
    event_type,
    actor_id,
    drop_point_id,
    batch_id,
    metadata
  ) values (
    p_garment_id,
    'dropped_off',
    p_collector,
    p_drop_point_id,
    v_batch_id,
    jsonb_build_object('route', p_route)
  );

  insert into public.custody_events (
    garment_id,
    event_type,
    actor_id,
    drop_point_id,
    batch_id,
    metadata
  ) values (
    p_garment_id,
    'batched',
    p_collector,
    p_drop_point_id,
    v_batch_id,
    jsonb_build_object('batch_id', v_batch_id, 'route', p_route)
  );

  -- 7. Tandai token handover intent sudah digunakan
  update public.handover_intents
  set used_at = now()
  where garment_id = p_garment_id
    and used_at is null;

  return jsonb_build_object(
    'success', true,
    'garment_id', p_garment_id,
    'batch_id', v_batch_id,
    'status', 'at_drop_point'
  );
end $$;

-- Batasi eksekusi RPC hanya untuk service_role
revoke all on function public.fn_create_garment from public, anon, authenticated;
revoke all on function public.fn_complete_transfer from public, anon, authenticated;
revoke all on function public.fn_drop_off from public, anon, authenticated;

grant execute on function public.fn_create_garment to service_role;
grant execute on function public.fn_complete_transfer to service_role;
grant execute on function public.fn_drop_off to service_role;
