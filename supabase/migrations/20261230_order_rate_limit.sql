-- Limite anti-abus : au maximum 3 commandes par numéro sur une fenêtre de 10 minutes.
-- S'applique à toute insertion dans orders, y compris via l'appel direct à create_order.
create index if not exists orders_customer_phone_created_at_idx
  on public.orders (customer_phone, created_at desc);

create or replace function public.limit_orders_per_phone()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_recent integer;
begin
  -- Sérialise les insertions concurrentes pour un même numéro
  perform pg_advisory_xact_lock(hashtext(new.customer_phone));

  select count(*) into v_recent
  from public.orders
  where customer_phone = new.customer_phone
    and created_at > now() - interval '10 minutes';

  if v_recent >= 3 then
    raise exception 'Trop de commandes récentes pour ce numéro. Patientez quelques minutes avant de recommander.';
  end if;

  return new;
end;
$$;

revoke all on function public.limit_orders_per_phone() from public;

drop trigger if exists orders_limit_per_phone on public.orders;
create trigger orders_limit_per_phone
  before insert on public.orders
  for each row execute function public.limit_orders_per_phone();
