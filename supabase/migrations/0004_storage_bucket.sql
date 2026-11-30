-- Migration 0004: Buat bucket private untuk foto pakaian dan foto label (T-100 · FR-015)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'garment-photos',
  'garment-photos',
  false,
  3145728, -- 3 MB
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update set
  public = false,
  file_size_limit = 3145728,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];
