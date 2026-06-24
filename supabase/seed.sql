-- ============================================================================
-- Seed data (optional) — run after creating your first auth user.
-- Gives the dashboard something to show.
-- ============================================================================

insert into public.garages (id, name, address, monthly_rent) values
  ('11111111-1111-1111-1111-111111111111', 'Main Garage', 'Mirpur, Dhaka', 25000)
on conflict (id) do nothing;

insert into public.vehicles (id, vehicle_code, vehicle_type, name, registration_number, model_year, color, purchase_date, purchase_price, status, garage_id, tax_token_expiry, fitness_expiry, insurance_expiry)
values
  ('a0000000-0000-0000-0000-000000000001', 'VH-001', 'cng', 'CNG Green 01', 'DHK-GA-11-1234', 2021, 'Green', '2021-03-10', 280000, 'on_rent', '11111111-1111-1111-1111-111111111111', current_date + 20, current_date + 5, current_date + 90),
  ('a0000000-0000-0000-0000-000000000002', 'VH-002', 'mini_truck', 'Mini Truck 02', 'DHK-TA-22-5678', 2020, 'Blue', '2020-07-01', 950000, 'active', '11111111-1111-1111-1111-111111111111', current_date + 120, current_date + 200, current_date - 3),
  ('a0000000-0000-0000-0000-000000000003', 'VH-003', 'pickup', 'Pickup 03', 'DHK-PA-33-9012', 2022, 'White', '2022-01-15', 1200000, 'maintenance', '11111111-1111-1111-1111-111111111111', current_date + 300, current_date + 300, current_date + 300)
on conflict (id) do nothing;

insert into public.drivers (id, name, mobile, nid_number, license_number, license_expiry, security_deposit, status)
values
  ('b0000000-0000-0000-0000-000000000001', 'Karim Mia', '01711000001', '1990123456', 'DL-100001', current_date + 60, 5000, 'active'),
  ('b0000000-0000-0000-0000-000000000002', 'Rahim Uddin', '01711000002', '1992123457', 'DL-100002', current_date + 4, 5000, 'active')
on conflict (id) do nothing;

insert into public.rentals (id, vehicle_id, driver_id, start_date, daily_rent, advance_amount, security_amount, status)
values
  ('c0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000001', current_date - 30, 800, 2000, 5000, 'active')
on conflict (id) do nothing;

insert into public.rent_collections (rental_id, collection_date, amount, payment_method)
select 'c0000000-0000-0000-0000-000000000001', current_date - g, 800, 'cash'
from generate_series(0, 9) g
on conflict do nothing;

insert into public.income (entry_date, amount, category, vehicle_id)
select current_date - (g*3), 800, 'daily_rent', 'a0000000-0000-0000-0000-000000000001'
from generate_series(0, 10) g;

insert into public.expenses (entry_date, amount, category, vehicle_id) values
  (current_date - 2, 1500, 'fuel', 'a0000000-0000-0000-0000-000000000001'),
  (current_date - 5, 3000, 'repair', 'a0000000-0000-0000-0000-000000000003'),
  (current_date - 1, 25000, 'garage_rent', null);

insert into public.loans (id, vehicle_id, lender_name, total_amount, installment_amount, start_date, end_date)
values ('d0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000003', 'City Bank', 800000, 20000, current_date - 90, current_date + 600)
on conflict (id) do nothing;

insert into public.loan_installments (loan_id, payment_date, amount)
select 'd0000000-0000-0000-0000-000000000001', current_date - (g*30), 20000
from generate_series(0, 2) g;
