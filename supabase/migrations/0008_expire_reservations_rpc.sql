-- Migrasi 0008: RPC fn_expire_reservations atomik (R-204, T-107)
-- Dasar Spesifikasi: PRD FR-043 ("Kedaluwarsa reservasi 7 hari (P1)") & FR-044 ("Batalkan listing/permintaan (P1)")
--
-- KEPUTUSAN D8=B: pembatalan reservasi kadaluarsa membatalkan request ('cancelled'), listing ('cancelled'), dan mengembalikan pakaian ke 'active'
--   - PRD FR-043 menyatakan: "peminta menekan 'Saya sudah menerima' -> transaksi atomik:
--     pemilik baru, status active, listing completed, event transferred. Kedaluwarsa reservasi 7 hari (P1)."
--   - Sesuai Keputusan D8=B:
--       * exchange_requests.status diubah menjadi 'cancelled'
--       * listings.status diubah menjadi 'cancelled' (melepaskan partial unique index satu listing aktif per pakaian)
--       * garments.status dikembalikan menjadi 'active' (sesuai enum garment_status yang tidak memiliki 'cancelled')
--         sehingga pemilik dapat mendaftarkannya kembali atau memilih rute akhir masa pakai.
--       * Kolom penanda waktu awal reservasi: COALESCE(exchange_requests.resolved_at, listings.updated_at).
--
-- Jaminan Pencegahan Deadlock (Deadlock Prevention):
--   Fungsi ini tidak menunggu kunci baris (SKIP LOCKED) sehingga tidak membentuk siklus tunggu.
--   Baris yang sedang dikunci transaksi lain akan diabaikan dan dihitung ke dalam skipped_count.

create or replace function public.fn_expire_reservations(
  p_days integer default 7,
  p_limit integer default 50
)
returns table (
  expired_count integer,
  skipped_count integer
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_cutoff timestamptz;
  v_now timestamptz := clock_timestamp();
  v_count integer := 0;
  v_skipped integer := 0;
  v_cand record;
  v_req record;
  v_listing record;
  v_garment record;
begin
  -- Validasi parameter p_days (1..30)
  if p_days is null or p_days < 1 or p_days > 30 then
    raise exception 'INVALID_PARAMETER: days must be between 1 and 30';
  end if;

  -- Hitung ambang batas kedaluwarsa dengan make_interval
  v_cutoff := v_now - make_interval(days => p_days);

  -- Loop kandidat reservasi kedaluwarsa dibatasi p_limit untuk mencegah transaksi raksasa
  -- Menggunakan coalesce(resolved_at, updated_at) untuk ketahanan data lama
  for v_cand in
    select 
      er.id as request_id,
      l.id as listing_id,
      l.garment_id as garment_id
    from public.exchange_requests er
    join public.listings l on l.id = er.listing_id
    where er.status = 'accepted'
      and coalesce(er.resolved_at, l.updated_at) < v_cutoff
      and l.status = 'reserved'
      and l.updated_at < v_cutoff
    order by er.id
    limit least(greatest(p_limit, 1), 500)
  loop
    -- Tahap 1: Kunci baris exchange_requests
    select id into v_req
    from public.exchange_requests
    where id = v_cand.request_id
      and status = 'accepted'
      and coalesce(resolved_at, v_now) < v_cutoff
    for update skip locked;

    if not found then
      v_skipped := v_skipped + 1;
      continue;
    end if;

    -- Tahap 2: Kunci baris listings (cek ulang updated_at < v_cutoff saat lock)
    select id, garment_id into v_listing
    from public.listings
    where id = v_cand.listing_id
      and status = 'reserved'
      and updated_at < v_cutoff
    for update skip locked;

    if not found then
      v_skipped := v_skipped + 1;
      continue;
    end if;

    -- Tahap 3: Kunci baris garments (cek status = 'reserved')
    select id into v_garment
    from public.garments
    where id = v_cand.garment_id
      and status = 'reserved'
    for update skip locked;

    if not found then
      v_skipped := v_skipped + 1;
      continue;
    end if;

    -- Mutasi 1: Batalkan exchange_request yang berstatus 'accepted'
    update public.exchange_requests
    set 
      status = 'cancelled',
      resolved_at = v_now
    where id = v_cand.request_id
      and status = 'accepted';

    -- Mutasi 2: Batalkan listing yang berstatus 'reserved'
    update public.listings
    set 
      status = 'cancelled',
      updated_at = v_now
    where id = v_cand.listing_id
      and status = 'reserved';

    -- Mutasi 3: Kembalikan status pakaian ke 'active' (dengan status guard)
    update public.garments
    set 
      status = 'active',
      updated_at = v_now
    where id = v_cand.garment_id
      and status = 'reserved';

    v_count := v_count + 1;
  end loop;

  return query select v_count, v_skipped;
end $$;

-- Hardening hak akses: hanya service_role yang berhak memanggil cron RPC
revoke all on function public.fn_expire_reservations(integer, integer) from public, anon, authenticated;
grant execute on function public.fn_expire_reservations(integer, integer) to service_role;
