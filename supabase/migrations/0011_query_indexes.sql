-- =============================================================================
-- Migrasi 0011: Indeks Query untuk Foreign Key & Filter (Fase 3 / R-309)
-- Persetujuan: APPROVE-0011
-- Database: Sandbox DEV (uwravixdnbarreysevoj)
-- =============================================================================

-- Migrasi 0011: indeks FK/kueri yang dipakai aplikasi
create index if not exists idx_listings_status_created
  on public.listings (status, created_at desc);
create index if not exists idx_exchange_requests_requester_created
  on public.exchange_requests (requester_id, created_at desc);
create index if not exists idx_exchange_requests_listing
  on public.exchange_requests (listing_id, id);
create index if not exists idx_batches_drop_point_created
  on public.batches (drop_point_id, created_at desc);
create index if not exists idx_drop_points_operator
  on public.drop_points (operator_id);
