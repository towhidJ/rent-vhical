-- ============================================================================
-- Row Level Security + Roles
-- ============================================================================
-- Role model:
--   super_admin : full access to everything
--   manager     : vehicles, drivers, rentals, collections, garages, maintenance
--   accountant  : income, expenses, reports (read others)
-- Any authenticated user can READ all operational tables (needed for dashboard
-- and reports); WRITE access is gated by role.
-- ============================================================================

-- Helper: current user's role
create or replace function public.current_role()
returns user_role language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.is_super_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(public.current_role() = 'super_admin', false);
$$;

-- Enable RLS
alter table public.profiles            enable row level security;
alter table public.garages             enable row level security;
alter table public.vehicles            enable row level security;
alter table public.vehicle_documents   enable row level security;
alter table public.drivers             enable row level security;
alter table public.rentals             enable row level security;
alter table public.rent_collections    enable row level security;
alter table public.income              enable row level security;
alter table public.expenses            enable row level security;
alter table public.maintenance_logs    enable row level security;
alter table public.garage_expenses     enable row level security;
alter table public.loans               enable row level security;
alter table public.loan_installments   enable row level security;
alter table public.notifications       enable row level security;

-- ----------------------------------------------------------------------------
-- profiles
-- ----------------------------------------------------------------------------
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles
  for select to authenticated using (true);

drop policy if exists profiles_update_self on public.profiles;
create policy profiles_update_self on public.profiles
  for update to authenticated
  using (id = auth.uid() or public.is_super_admin())
  with check (id = auth.uid() or public.is_super_admin());

drop policy if exists profiles_admin_all on public.profiles;
create policy profiles_admin_all on public.profiles
  for all to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());

-- ----------------------------------------------------------------------------
-- Generic: read for all authenticated; write per role.
-- Helper macro replicated per table below.
-- ----------------------------------------------------------------------------

-- Tables managed by super_admin + manager
do $$
declare t text;
begin
  foreach t in array array['vehicles','vehicle_documents','drivers','rentals','rent_collections','maintenance_logs','garages','vehicle_garages_skip'] loop
    if to_regclass('public.'||t) is null then continue; end if;
    execute format('drop policy if exists %I_read on public.%I', t, t);
    execute format('create policy %I_read on public.%I for select to authenticated using (true)', t, t);
    execute format('drop policy if exists %I_write on public.%I', t, t);
    execute format($f$create policy %I_write on public.%I for all to authenticated
      using (public.current_role() in ('super_admin','manager'))
      with check (public.current_role() in ('super_admin','manager'))$f$, t, t);
  end loop;
end $$;

-- Tables managed by super_admin + accountant
do $$
declare t text;
begin
  foreach t in array array['income','expenses','garage_expenses','loans','loan_installments'] loop
    execute format('drop policy if exists %I_read on public.%I', t, t);
    execute format('create policy %I_read on public.%I for select to authenticated using (true)', t, t);
    execute format('drop policy if exists %I_write on public.%I', t, t);
    execute format($f$create policy %I_write on public.%I for all to authenticated
      using (public.current_role() in ('super_admin','accountant'))
      with check (public.current_role() in ('super_admin','accountant'))$f$, t, t);
  end loop;
end $$;

-- notifications: read all, write any authenticated (system-generated + mark read)
drop policy if exists notifications_read on public.notifications;
create policy notifications_read on public.notifications
  for select to authenticated using (true);
drop policy if exists notifications_write on public.notifications;
create policy notifications_write on public.notifications
  for all to authenticated using (true) with check (true);
