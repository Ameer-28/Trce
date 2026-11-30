-- ===== RPC: fn_accept_request (R-103) =====
-- Menjamin penerimaan permintaan pertukaran pakaian secara atomik dengan FOR UPDATE
-- Mencegah race condition ketika dua pihak mencoba menerima/mengubah status bersamaan.
--
-- [DOKUMENTASI URUTAN PENGUNCIAN / LOCKING ORDER]:
-- Urutan penguncian baris transaksi:
--   1. exchange_requests (FOR UPDATE)
--   2. listings (FOR UPDATE)
--   3. garments (FOR UPDATE)
--
-- [PERBANDINGAN DENGAN fn_complete_transfer (0003)]:
-- fn_complete_transfer di 0003 mengunci baris dengan urutan yang sama:
--   1. exchange_requests (FOR UPDATE)
--   2. listings (FOR UPDATE)
--   3. garments (UPDATE implisit / row lock)
-- Karena kedua RPC mengunci relasi dengan urutan hierarkis yang identik
-- (request -> listing -> garment), maka dijamin bebas risiko deadlock antar-transaksi.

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
begin
  -- 1. Kunci dan ambil exchange request secara eksklusif
  select * into v_request
  from public.exchange_requests
  where id = p_request_id
  for update;

  if not found then
    raise exception 'NOT_FOUND: Permintaan pertukaran tidak ditemukan.';
  end if;

  if v_request.status <> 'pending' then
    raise exception 'INVALID_STATE: Permintaan ini sudah berstatus "%" dan tidak dapat diubah lagi.', v_request.status;
  end if;

  -- 2. Kunci dan ambil listing terkait secara eksklusif
  select * into v_listing
  from public.listings
  where id = v_request.listing_id
  for update;

  if not found then
    raise exception 'NOT_FOUND: Listing pakaian tidak ditemukan.';
  end if;

  -- Validasi kepemilikan listing oleh aktor
  if v_listing.owner_id <> p_actor then
    raise exception 'FORBIDDEN: Anda bukan pemilik pakaian dalam permintaan ini.';
  end if;

  if v_listing.status <> 'open' then
    raise exception 'INVALID_STATE: Listing ini sudah tidak berstatus open (status saat ini: "%").', v_listing.status;
  end if;

  -- 3. Kunci dan ambil data pakaian terkait secara eksklusif
  select * into v_garment
  from public.garments
  where id = v_listing.garment_id
  for update;

  if not found then
    raise exception 'NOT_FOUND: Data pakaian tidak ditemukan.';
  end if;

  -- Validasi pakaian masih milik aktor
  if v_garment.owner_id <> p_actor then
    raise exception 'FORBIDDEN: Pakaian tidak lagi dimiliki oleh aktor.';
  end if;

  if v_garment.status <> 'listed' and v_garment.status <> 'active' then
    raise exception 'INVALID_STATE: Status pakaian tidak valid untuk direservasi (status: "%").', v_garment.status;
  end if;

  -- 4. Mutasi atomik:
  -- 4a. Update status request menjadi 'accepted'
  update public.exchange_requests
  set status = 'accepted',
      resolved_at = now()
  where id = p_request_id;

  -- 4b. Tolak secara otomatis seluruh permintaan pending lainnya pada listing ini
  update public.exchange_requests
  set status = 'declined',
      resolved_at = now()
  where listing_id = v_listing.id
    and id <> p_request_id
    and status = 'pending';
  get diagnostics v_declined_count = row_count;

  -- 4c. Update listing menjadi 'reserved'
  update public.listings
  set status = 'reserved',
      updated_at = now()
  where id = v_listing.id;

  -- 4d. Update pakaian menjadi 'reserved'
  update public.garments
  set status = 'reserved',
      updated_at = now()
  where id = v_garment.id;

  return jsonb_build_object(
    'success', true,
    'request_id', p_request_id,
    'listing_id', v_listing.id,
    'garment_id', v_garment.id,
    'declined_other_requests_count', v_declined_count
  );
end $$;

-- Batasi hak eksekusi RPC hanya untuk service_role
revoke all on function public.fn_accept_request(uuid, uuid) from public, anon, authenticated;
grant execute on function public.fn_accept_request(uuid, uuid) to service_role;
