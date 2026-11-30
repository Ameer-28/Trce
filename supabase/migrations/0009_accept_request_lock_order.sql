-- Migrasi 0009: urutan kunci fn_accept_request bebas-deadlock (R-103)
-- Urutan kunci global: listing -> garment -> seluruh request listing (ORDER BY id).
create or replace function public.fn_accept_request(
  p_request_id uuid,
  p_actor uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_request public.exchange_requests%rowtype;
  v_listing public.listings%rowtype;
  v_garment public.garments%rowtype;
  v_declined_count int := 0;
  v_now timestamptz := clock_timestamp();
begin
  -- 1. Baca tanpa kunci, hanya untuk menemukan listing induk.
  select * into v_request from public.exchange_requests where id = p_request_id;
  if not found then
    raise exception 'NOT_FOUND: Permintaan pertukaran tidak ditemukan.';
  end if;

  -- 2. Kunci listing lebih dulu.
  select * into v_listing from public.listings where id = v_request.listing_id for update;
  if not found then
    raise exception 'NOT_FOUND: Listing pakaian tidak ditemukan.';
  end if;
  if v_listing.owner_id <> p_actor then
    raise exception 'FORBIDDEN: Anda bukan pemilik pakaian dalam permintaan ini.';
  end if;
  if v_listing.status <> 'open' then
    raise exception 'INVALID_STATE: Listing ini sudah tidak berstatus open (status saat ini: "%").', v_listing.status;
  end if;

  -- 3. Kunci pakaian.
  select * into v_garment from public.garments where id = v_listing.garment_id for update;
  if not found then
    raise exception 'NOT_FOUND: Data pakaian tidak ditemukan.';
  end if;
  if v_garment.owner_id <> p_actor then
    raise exception 'FORBIDDEN: Pakaian tidak lagi dimiliki oleh aktor.';
  end if;
  if v_garment.status <> 'listed' and v_garment.status <> 'active' then
    raise exception 'INVALID_STATE: Status pakaian tidak valid untuk direservasi (status: "%").', v_garment.status;
  end if;

  -- 4. Kunci seluruh request pada listing ini dengan urutan deterministik.
  perform 1 from public.exchange_requests
  where listing_id = v_listing.id
  order by id asc
  for update;

  -- 5. Validasi ulang request target setelah terkunci.
  select * into v_request from public.exchange_requests where id = p_request_id;
  if v_request.status <> 'pending' then
    raise exception 'INVALID_STATE: Permintaan ini sudah berstatus "%" dan tidak dapat diubah lagi.', v_request.status;
  end if;

  -- 6. Mutasi atomik.
  update public.exchange_requests
  set status = 'accepted', resolved_at = v_now
  where id = p_request_id;

  update public.exchange_requests
  set status = 'declined', resolved_at = v_now
  where listing_id = v_listing.id and id <> p_request_id and status = 'pending';
  get diagnostics v_declined_count = row_count;

  update public.listings set status = 'reserved', updated_at = v_now where id = v_listing.id;
  update public.garments set status = 'reserved', updated_at = v_now where id = v_garment.id;

  return jsonb_build_object(
    'success', true,
    'request_id', p_request_id,
    'listing_id', v_listing.id,
    'garment_id', v_garment.id,
    'declined_other_requests_count', v_declined_count
  );
end $$;

revoke all on function public.fn_accept_request(uuid, uuid) from public, anon, authenticated;
grant execute on function public.fn_accept_request(uuid, uuid) to service_role;
