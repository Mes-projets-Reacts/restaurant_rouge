-- Accélère le tri récent et les agrégats sur les commandes
create index if not exists orders_created_at_idx on public.orders (created_at desc);
create index if not exists orders_status_created_at_idx on public.orders (status, created_at desc);

-- Statistiques d'administration calculées côté base (une seule requête, sans transférer l'historique)
create or replace function public.get_admin_stats()
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_today_start timestamptz;
  v_total_orders integer;
  v_today_orders integer;
  v_today_revenue bigint;
  v_all_time_revenue bigint;
  v_on_site integer;
  v_takeaway integer;
  v_delivery integer;
  v_available_dishes integer;
begin
  if not public.is_owner() then
    raise exception 'Non autorisé';
  end if;

  v_today_start := ((now() at time zone 'Africa/Dakar')::date::timestamp at time zone 'Africa/Dakar');

  select
    count(*)::integer,
    count(*) filter (
      where created_at >= v_today_start and created_at < v_today_start + interval '1 day'
    )::integer,
    coalesce(sum(total) filter (
      where created_at >= v_today_start and created_at < v_today_start + interval '1 day'
    ), 0)::bigint,
    coalesce(sum(total), 0)::bigint,
    count(*) filter (where delivery_mode = 'on_site')::integer,
    count(*) filter (where delivery_mode = 'takeaway')::integer,
    count(*) filter (where delivery_mode = 'delivery')::integer
  into
    v_total_orders,
    v_today_orders,
    v_today_revenue,
    v_all_time_revenue,
    v_on_site,
    v_takeaway,
    v_delivery
  from public.orders;

  select count(*)::integer
  into v_available_dishes
  from public.dishes
  where is_available = true;

  return jsonb_build_object(
    'total_orders', v_total_orders,
    'today_orders', v_today_orders,
    'today_revenue', v_today_revenue,
    'all_time_revenue', v_all_time_revenue,
    'available_dishes', v_available_dishes,
    'mode_counts', jsonb_build_object(
      'on_site', v_on_site,
      'takeaway', v_takeaway,
      'delivery', v_delivery
    )
  );
end;
$$;

revoke all on function public.get_admin_stats() from public;
grant execute on function public.get_admin_stats() to authenticated;
