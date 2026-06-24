-- ============================================================================
-- Vehicle Rental Management System — Schema
-- ============================================================================
-- Run this in the Supabase SQL editor (or via `supabase db push`).
-- It is idempotent-friendly for a fresh project.
-- ============================================================================

create extension if not exists "uuid-ossp";

-- ----------------------------------------------------------------------------
-- Enums
-- ----------------------------------------------------------------------------
do $$ begin
  create type user_role as enum ('super_admin', 'manager', 'accountant');
exception when duplicate_object then null; end $$;

do $$ begin
  create type vehicle_type as enum ('cng', 'auto_rickshaw', 'mini_truck', 'pickup', 'covered_van', 'private');
exception when duplicate_object then null; end $$;

do $$ begin
  create type vehicle_status as enum ('active', 'on_rent', 'maintenance', 'garage', 'sold');
exception when duplicate_object then null; end $$;

do $$ begin
  create type driver_status as enum ('active', 'blacklisted', 'inactive');
exception when duplicate_object then null; end $$;

do $$ begin
  create type rental_status as enum ('active', 'closed');
exception when duplicate_object then null; end $$;

do $$ begin
  create type payment_method as enum ('cash', 'bank', 'mobile_banking');
exception when duplicate_object then null; end $$;

do $$ begin
  create type income_category as enum ('daily_rent', 'vehicle_sale', 'other');
exception when duplicate_object then null; end $$;

do $$ begin
  create type expense_category as enum (
    'fuel', 'engine_oil', 'tire', 'battery', 'repair', 'maintenance',
    'tax_token', 'fitness', 'insurance', 'route_permit',
    'garage_rent', 'staff_salary', 'utility_bills', 'miscellaneous'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type service_type as enum (
    'engine_oil_change', 'tire_change', 'brake_service',
    'battery_replacement', 'general_service', 'engine_work'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type notification_type as enum (
    'tax_token_expiry', 'fitness_expiry', 'insurance_expiry', 'route_permit_expiry',
    'driver_license_expiry', 'loan_installment_due', 'rent_due', 'maintenance_due'
  );
exception when duplicate_object then null; end $$;

-- ----------------------------------------------------------------------------
-- Users / profiles (mirrors auth.users)
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text,
  role user_role not null default 'manager',
  avatar_url text,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- Garages
-- ----------------------------------------------------------------------------
create table if not exists public.garages (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  address text,
  monthly_rent numeric(12,2) not null default 0,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- Vehicles
-- ----------------------------------------------------------------------------
create table if not exists public.vehicles (
  id uuid primary key default uuid_generate_v4(),
  vehicle_code text unique not null,
  vehicle_type vehicle_type not null,
  name text not null,
  registration_number text,
  chassis_number text,
  engine_number text,
  model_year int,
  color text,
  -- purchase
  purchase_date date,
  purchase_price numeric(12,2) default 0,
  seller_name text,
  seller_phone text,
  -- status
  status vehicle_status not null default 'active',
  garage_id uuid references public.garages(id) on delete set null,
  image_url text,
  -- expiry
  tax_token_expiry date,
  fitness_expiry date,
  insurance_expiry date,
  route_permit_expiry date,
  created_at timestamptz not null default now()
);

create index if not exists idx_vehicles_status on public.vehicles(status);
create index if not exists idx_vehicles_type on public.vehicles(vehicle_type);

-- Vehicle documents (uploaded files metadata)
create table if not exists public.vehicle_documents (
  id uuid primary key default uuid_generate_v4(),
  vehicle_id uuid not null references public.vehicles(id) on delete cascade,
  doc_type text not null, -- registration, insurance, tax_token, fitness, image, other
  file_url text not null,
  file_name text,
  created_at timestamptz not null default now()
);
create index if not exists idx_vehicle_documents_vehicle on public.vehicle_documents(vehicle_id);

-- ----------------------------------------------------------------------------
-- Drivers
-- ----------------------------------------------------------------------------
create table if not exists public.drivers (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  father_name text,
  mobile text,
  address text,
  nid_number text,
  license_number text,
  license_expiry date,
  photo_url text,
  nid_url text,
  license_url text,
  guarantor_name text,
  guarantor_mobile text,
  security_deposit numeric(12,2) default 0,
  status driver_status not null default 'active',
  created_at timestamptz not null default now()
);
create index if not exists idx_drivers_status on public.drivers(status);

-- ----------------------------------------------------------------------------
-- Rentals
-- ----------------------------------------------------------------------------
create table if not exists public.rentals (
  id uuid primary key default uuid_generate_v4(),
  vehicle_id uuid not null references public.vehicles(id) on delete cascade,
  driver_id uuid not null references public.drivers(id) on delete cascade,
  start_date date not null,
  end_date date,
  daily_rent numeric(12,2) not null default 0,
  advance_amount numeric(12,2) default 0,
  security_amount numeric(12,2) default 0,
  status rental_status not null default 'active',
  created_at timestamptz not null default now()
);
create index if not exists idx_rentals_vehicle on public.rentals(vehicle_id);
create index if not exists idx_rentals_driver on public.rentals(driver_id);
create index if not exists idx_rentals_status on public.rentals(status);

-- A vehicle cannot have two active rentals at once.
create unique index if not exists uniq_active_rental_per_vehicle
  on public.rentals(vehicle_id) where (status = 'active');

-- ----------------------------------------------------------------------------
-- Rent collections
-- ----------------------------------------------------------------------------
create table if not exists public.rent_collections (
  id uuid primary key default uuid_generate_v4(),
  rental_id uuid not null references public.rentals(id) on delete cascade,
  collection_date date not null default current_date,
  amount numeric(12,2) not null default 0,
  payment_method payment_method not null default 'cash',
  notes text,
  created_at timestamptz not null default now()
);
create index if not exists idx_collections_rental on public.rent_collections(rental_id);
create index if not exists idx_collections_date on public.rent_collections(collection_date);

-- ----------------------------------------------------------------------------
-- Income
-- ----------------------------------------------------------------------------
create table if not exists public.income (
  id uuid primary key default uuid_generate_v4(),
  entry_date date not null default current_date,
  amount numeric(12,2) not null default 0,
  category income_category not null default 'other',
  vehicle_id uuid references public.vehicles(id) on delete set null,
  notes text,
  created_at timestamptz not null default now()
);
create index if not exists idx_income_date on public.income(entry_date);

-- ----------------------------------------------------------------------------
-- Expenses
-- ----------------------------------------------------------------------------
create table if not exists public.expenses (
  id uuid primary key default uuid_generate_v4(),
  entry_date date not null default current_date,
  amount numeric(12,2) not null default 0,
  category expense_category not null default 'miscellaneous',
  vehicle_id uuid references public.vehicles(id) on delete set null,
  garage_id uuid references public.garages(id) on delete set null,
  notes text,
  created_at timestamptz not null default now()
);
create index if not exists idx_expenses_date on public.expenses(entry_date);
create index if not exists idx_expenses_vehicle on public.expenses(vehicle_id);

-- ----------------------------------------------------------------------------
-- Maintenance logs
-- ----------------------------------------------------------------------------
create table if not exists public.maintenance_logs (
  id uuid primary key default uuid_generate_v4(),
  vehicle_id uuid not null references public.vehicles(id) on delete cascade,
  service_type service_type not null,
  service_date date not null default current_date,
  next_service_date date,
  cost numeric(12,2) not null default 0,
  notes text,
  created_at timestamptz not null default now()
);
create index if not exists idx_maintenance_vehicle on public.maintenance_logs(vehicle_id);

-- ----------------------------------------------------------------------------
-- Garage expenses
-- ----------------------------------------------------------------------------
create table if not exists public.garage_expenses (
  id uuid primary key default uuid_generate_v4(),
  garage_id uuid not null references public.garages(id) on delete cascade,
  entry_date date not null default current_date,
  category text not null default 'rent', -- rent, electricity, security, staff_salary
  amount numeric(12,2) not null default 0,
  notes text,
  created_at timestamptz not null default now()
);
create index if not exists idx_garage_expenses_garage on public.garage_expenses(garage_id);

-- ----------------------------------------------------------------------------
-- Loans + installments
-- ----------------------------------------------------------------------------
create table if not exists public.loans (
  id uuid primary key default uuid_generate_v4(),
  vehicle_id uuid references public.vehicles(id) on delete set null,
  lender_name text not null,
  total_amount numeric(12,2) not null default 0,
  installment_amount numeric(12,2) not null default 0,
  start_date date,
  end_date date,
  created_at timestamptz not null default now()
);
create index if not exists idx_loans_vehicle on public.loans(vehicle_id);

create table if not exists public.loan_installments (
  id uuid primary key default uuid_generate_v4(),
  loan_id uuid not null references public.loans(id) on delete cascade,
  payment_date date not null default current_date,
  amount numeric(12,2) not null default 0,
  notes text,
  created_at timestamptz not null default now()
);
create index if not exists idx_loan_installments_loan on public.loan_installments(loan_id);

-- ----------------------------------------------------------------------------
-- Notifications
-- ----------------------------------------------------------------------------
create table if not exists public.notifications (
  id uuid primary key default uuid_generate_v4(),
  type notification_type not null,
  title text not null,
  message text,
  due_date date,
  is_read boolean not null default false,
  ref_table text,
  ref_id uuid,
  created_at timestamptz not null default now()
);
create index if not exists idx_notifications_read on public.notifications(is_read);

-- ----------------------------------------------------------------------------
-- Trigger: create profile row on signup
-- ----------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    coalesce((new.raw_user_meta_data->>'role')::user_role, 'manager')
  )
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
