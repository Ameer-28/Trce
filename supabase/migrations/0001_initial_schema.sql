-- ===== Enums =====
create type user_role as enum ('consumer', 'collector', 'admin');
create type fiber_type as enum ('cotton', 'linen', 'viscose', 'polyester', 'nylon', 'acrylic', 'wool', 'elastane', 'other');
create type fiber_class as enum ('cellulose_pure', 'synthetic_pure', 'other_pure', 'blend', 'unknown');
create type composition_source as enum ('label', 'estimated', 'unknown');
create type garment_condition as enum ('wearable', 'repairable', 'not_wearable');
create type garment_category as enum ('top', 'bottom', 'dress', 'outerwear', 'other');
create type garment_status as enum ('active', 'listed', 'reserved', 'at_drop_point', 'handed_over');
create type route_type as enum ('reuse', 'repair', 'recycle_cellulose', 'recycle_synthetic', 'downcycle_blend', 'manual_sort');
create type listing_type as enum ('swap', 'donate');
create type listing_status as enum ('open', 'reserved', 'completed', 'cancelled');
create type request_status as enum ('pending', 'accepted', 'declined', 'cancelled', 'completed');
create type drop_point_type as enum ('drop_box', 'bank_sampah', 'community', 'repair_workshop', 'thrift_partner', 'recycler');
create type batch_status as enum ('open', 'sealed', 'handed_over');
create type custody_event_type as enum (
  'created',
  'composition_updated',
  'composition_verified',
  'listed',
  'listing_cancelled',
  'transferred',
  'handover_initiated',
  'dropped_off',
  'batched',
  'batch_handed_over'
);

-- ===== Profiles =====
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 2 and 50),
  city text,
  role user_role not null default 'consumer',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ===== Drop Points =====
create table drop_points (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  type drop_point_type not null,
  address text,
  city text not null,
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  accepted_routes route_type[] not null check (cardinality(accepted_routes) > 0),
  operator_id uuid references profiles(id),
  opening_hours text,
  contact text,
  is_active boolean not null default true,
  is_verified boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index idx_drop_points_city_active on drop_points (city) where is_active;

-- ===== Garments =====
create table garments (
  id uuid primary key default gen_random_uuid(),
  public_code text not null unique check (public_code ~ '^TR-[0-9A-HJKMNP-TV-Z]{8}$'),
  owner_id uuid not null references profiles(id),
  name text not null check (char_length(name) between 2 and 80),
  category garment_category not null,
  size text check (char_length(size) <= 10),
  color text check (char_length(color) <= 30),
  condition garment_condition not null,
  composition_source composition_source not null,
  fiber_class fiber_class not null,
  verified_at timestamptz,
  verified_by uuid references profiles(id),
  status garment_status not null default 'active',
  note text check (char_length(note) <= 300),
  photo_path text,
  label_photo_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index idx_garments_owner on garments (owner_id) where deleted_at is null;
create index idx_garments_status on garments (status);

-- ===== Garment Fibers =====
create table garment_fibers (
  garment_id uuid not null references garments(id) on delete cascade,
  fiber_type fiber_type not null,
  percentage smallint not null check (percentage between 1 and 100),
  primary key (garment_id, fiber_type)
);

-- ===== Batches =====
create table batches (
  id uuid primary key default gen_random_uuid(),
  drop_point_id uuid not null references drop_points(id),
  route route_type not null check (route in ('recycle_cellulose', 'recycle_synthetic', 'downcycle_blend', 'manual_sort')),
  status batch_status not null default 'open',
  recipient_name text,
  sealed_at timestamptz,
  handed_over_at timestamptz,
  created_by uuid references profiles(id),
  created_at timestamptz not null default now()
);
create unique index uq_open_batch on batches (drop_point_id, route) where status = 'open';

-- ===== Batch Items =====
create table batch_items (
  batch_id uuid not null references batches(id) on delete cascade,
  garment_id uuid not null unique references garments(id),
  added_at timestamptz not null default now(),
  primary key (batch_id, garment_id)
);

-- ===== Custody Events =====
create table custody_events (
  id bigint generated always as identity primary key,
  garment_id uuid not null references garments(id),
  event_type custody_event_type not null,
  actor_id uuid references profiles(id) on delete set null,
  from_owner_id uuid references profiles(id) on delete set null,
  to_owner_id uuid references profiles(id) on delete set null,
  drop_point_id uuid references drop_points(id),
  batch_id uuid references batches(id),
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index idx_custody_events_garment_created on custody_events (garment_id, created_at);

-- ===== Listings =====
create table listings (
  id uuid primary key default gen_random_uuid(),
  garment_id uuid not null references garments(id),
  owner_id uuid not null references profiles(id),
  type listing_type not null,
  description text check (char_length(description) <= 300),
  city text not null,
  status listing_status not null default 'open',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index uq_listing_active_per_garment on listings (garment_id) where status in ('open', 'reserved');

-- ===== Exchange Requests =====
create table exchange_requests (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references listings(id),
  requester_id uuid not null references profiles(id),
  message text check (char_length(message) <= 200),
  status request_status not null default 'pending',
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);
create unique index uq_pending_request on exchange_requests (listing_id, requester_id) where status = 'pending';

-- ===== Handover Intents =====
create table handover_intents (
  id uuid primary key default gen_random_uuid(),
  garment_id uuid not null references garments(id),
  owner_id uuid not null references profiles(id),
  drop_point_id uuid not null references drop_points(id),
  token_hash text not null,
  attempts smallint not null default 0,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index uq_active_intent on handover_intents (garment_id) where used_at is null;
