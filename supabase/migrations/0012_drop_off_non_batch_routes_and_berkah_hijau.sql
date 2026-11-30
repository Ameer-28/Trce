-- Migration 0012: Align Bank Sampah Induk Berkah Hijau accepted_routes & FR-031 non-batch drop-offs

-- 1. Ensure Bank Sampah Induk Berkah Hijau accepts reuse & repair routes so consumers can select it
--    during handover alongside recycling/sorting routes.
update public.drop_points
set
  accepted_routes = array[
    'reuse',
    'repair',
    'recycle_cellulose',
    'recycle_synthetic',
    'downcycle_blend',
    'manual_sort'
  ]::public.route_type[],
  updated_at = now()
where id = '570474cd-24e2-4dbb-a176-567b2c57668f';

-- 2. Update fn_drop_off per PRD.md FR-031:
--    Assign to open batch ONLY when route is a terminal batch route
--    ('recycle_cellulose', 'recycle_synthetic', 'downcycle_blend', 'manual_sort');
--    also cancel any open listing when a listed garment is dropped off.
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
  v_batch_id uuid := null;
  v_fiber jsonb;
begin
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

  if p_route in ('recycle_cellulose', 'recycle_synthetic', 'downcycle_blend', 'manual_sort') then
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

    insert into public.batch_items (
      batch_id,
      garment_id
    ) values (
      v_batch_id,
      p_garment_id
    );
  end if;

  update public.listings
  set status = 'cancelled', updated_at = now()
  where garment_id = p_garment_id
    and status = 'open';

  update public.garments
  set
    status = 'at_drop_point',
    updated_at = now()
  where id = p_garment_id;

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

  if v_batch_id is not null then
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
  end if;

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

revoke all on function public.fn_drop_off from public, anon, authenticated;
grant execute on function public.fn_drop_off to service_role;
