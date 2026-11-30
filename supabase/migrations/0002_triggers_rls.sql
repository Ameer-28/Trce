-- ===== Trigger Profil Otomatis saat Auth User dibuat =====
create or replace function public.fn_handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data->>'display_name'), ''), 'Pengguna')
  );
  return new;
end $$;

create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.fn_handle_new_user();

-- ===== Trigger Append-Only untuk custody_events =====
create or replace function public.fn_block_mutation()
returns trigger
language plpgsql
as $$
begin
  raise exception 'custody_events is append-only';
end $$;

create or replace trigger trg_custody_append_only
  before update or delete on public.custody_events
  for each row execute function public.fn_block_mutation();

-- ===== RLS Deny-All pada Seluruh Tabel Public =====
alter table public.profiles enable row level security;
alter table public.drop_points enable row level security;
alter table public.garments enable row level security;
alter table public.garment_fibers enable row level security;
alter table public.batches enable row level security;
alter table public.batch_items enable row level security;
alter table public.custody_events enable row level security;
alter table public.listings enable row level security;
alter table public.exchange_requests enable row level security;
alter table public.handover_intents enable row level security;

-- Cabut akses langsung dari anon dan authenticated (seluruh data diakses melalui API Hono)
revoke all on all tables in schema public from anon, authenticated;
revoke all on all functions in schema public from anon, authenticated, public;
