-- Migrasi 0007: PostGIS + fn_nearby_drop_points (R-203, D4)
create extension if not exists postgis with schema extensions;

create index if not exists idx_drop_points_geo
on public.drop_points
using gist (
  (extensions.st_setsrid(extensions.st_makepoint(longitude, latitude), 4326)::extensions.geography)
);

create or replace function public.fn_nearby_drop_points(
  p_latitude double precision,
  p_longitude double precision,
  p_radius_km double precision default 50.0,
  p_route public.route_type default null,
  p_city text default null,
  p_limit integer default 20
)
returns table (
  id uuid,
  name text,
  type public.drop_point_type,
  address text,
  city text,
  latitude double precision,
  longitude double precision,
  accepted_routes public.route_type[],
  opening_hours text,
  contact text,
  is_active boolean,
  is_verified boolean,
  created_at timestamptz,
  updated_at timestamptz,
  distance_km double precision
)
language sql
stable
set search_path = ''
as $$
  select
    dp.id, dp.name, dp.type, dp.address, dp.city, dp.latitude, dp.longitude,
    dp.accepted_routes, dp.opening_hours, dp.contact, dp.is_active, dp.is_verified,
    dp.created_at, dp.updated_at,
    round((extensions.st_distance(
      extensions.st_setsrid(extensions.st_makepoint(dp.longitude, dp.latitude), 4326)::extensions.geography,
      extensions.st_setsrid(extensions.st_makepoint(p_longitude, p_latitude), 4326)::extensions.geography
    ) / 1000.0)::numeric, 1)::double precision as distance_km
  from public.drop_points dp
  where dp.is_active
    and extensions.st_dwithin(
      extensions.st_setsrid(extensions.st_makepoint(dp.longitude, dp.latitude), 4326)::extensions.geography,
      extensions.st_setsrid(extensions.st_makepoint(p_longitude, p_latitude), 4326)::extensions.geography,
      least(greatest(p_radius_km, 0.1), 500.0) * 1000.0
    )
    and (p_route is null or p_route = any (dp.accepted_routes))
    and (p_city is null or position(lower(p_city) in lower(dp.city)) > 0)
  order by extensions.st_distance(
      extensions.st_setsrid(extensions.st_makepoint(dp.longitude, dp.latitude), 4326)::extensions.geography,
      extensions.st_setsrid(extensions.st_makepoint(p_longitude, p_latitude), 4326)::extensions.geography
    ) asc
  limit least(greatest(p_limit, 1), 100);
$$;

revoke all on function public.fn_nearby_drop_points(double precision, double precision, double precision, public.route_type, text, integer) from public, anon, authenticated;
grant execute on function public.fn_nearby_drop_points(double precision, double precision, double precision, public.route_type, text, integer) to service_role;
