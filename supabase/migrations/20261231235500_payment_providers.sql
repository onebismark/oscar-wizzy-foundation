-- Record which payment service handled each donation, and let the thanks page read a
-- donation's status by its unguessable reference (status and amount only).
alter table public.donations add column if not exists provider text;

create or replace function public.donation_state(p_reference text)
returns table (status text, amount numeric)
language sql stable security definer set search_path = ''
as $$ select d.status, d.amount from public.donations d where d.reference = p_reference limit 1 $$;

revoke all on function public.donation_state(text) from public;
grant execute on function public.donation_state(text) to anon, authenticated;
