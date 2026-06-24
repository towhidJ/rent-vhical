/**
 * Generated-style database types. Hand-authored to mirror supabase/migrations.
 * If you regenerate with `supabase gen types typescript`, replace this file.
 */

export type UserRole = "super_admin" | "manager" | "accountant";
export type VehicleType =
  | "cng"
  | "auto_rickshaw"
  | "mini_truck"
  | "pickup"
  | "covered_van"
  | "private";
export type VehicleStatus = "active" | "on_rent" | "maintenance" | "garage" | "sold";
export type DriverStatus = "active" | "blacklisted" | "inactive";
export type RentalStatus = "active" | "closed";
export type PaymentMethod = "cash" | "bank" | "mobile_banking";
export type IncomeCategory = "daily_rent" | "vehicle_sale" | "other";
export type ExpenseCategory =
  | "fuel"
  | "engine_oil"
  | "tire"
  | "battery"
  | "repair"
  | "maintenance"
  | "tax_token"
  | "fitness"
  | "insurance"
  | "route_permit"
  | "garage_rent"
  | "staff_salary"
  | "utility_bills"
  | "miscellaneous";
export type ServiceType =
  | "engine_oil_change"
  | "tire_change"
  | "brake_service"
  | "battery_replacement"
  | "general_service"
  | "engine_work";
export type NotificationType =
  | "tax_token_expiry"
  | "fitness_expiry"
  | "insurance_expiry"
  | "route_permit_expiry"
  | "driver_license_expiry"
  | "loan_installment_due"
  | "rent_due"
  | "maintenance_due";

export interface Profile {
  id: string;
  full_name: string;
  email: string | null;
  role: UserRole;
  avatar_url: string | null;
  created_at: string;
}

export interface Garage {
  id: string;
  name: string;
  address: string | null;
  monthly_rent: number;
  created_at: string;
}

export interface Vehicle {
  id: string;
  vehicle_code: string;
  vehicle_type: VehicleType;
  name: string;
  registration_number: string | null;
  chassis_number: string | null;
  engine_number: string | null;
  model_year: number | null;
  color: string | null;
  purchase_date: string | null;
  purchase_price: number | null;
  seller_name: string | null;
  seller_phone: string | null;
  status: VehicleStatus;
  garage_id: string | null;
  image_url: string | null;
  tax_token_expiry: string | null;
  fitness_expiry: string | null;
  insurance_expiry: string | null;
  route_permit_expiry: string | null;
  created_at: string;
}

export interface VehicleDocument {
  id: string;
  vehicle_id: string;
  doc_type: string;
  file_url: string;
  file_name: string | null;
  created_at: string;
}

export interface Driver {
  id: string;
  name: string;
  father_name: string | null;
  mobile: string | null;
  address: string | null;
  nid_number: string | null;
  license_number: string | null;
  license_expiry: string | null;
  photo_url: string | null;
  nid_url: string | null;
  license_url: string | null;
  guarantor_name: string | null;
  guarantor_mobile: string | null;
  security_deposit: number;
  status: DriverStatus;
  created_at: string;
}

export interface Rental {
  id: string;
  vehicle_id: string;
  driver_id: string;
  start_date: string;
  end_date: string | null;
  daily_rent: number;
  advance_amount: number;
  security_amount: number;
  status: RentalStatus;
  created_at: string;
  // joined
  vehicle?: Vehicle;
  driver?: Driver;
}

export interface RentCollection {
  id: string;
  rental_id: string;
  collection_date: string;
  amount: number;
  payment_method: PaymentMethod;
  notes: string | null;
  created_at: string;
  rental?: Rental;
}

export interface Income {
  id: string;
  entry_date: string;
  amount: number;
  category: IncomeCategory;
  vehicle_id: string | null;
  notes: string | null;
  created_at: string;
  vehicle?: Vehicle;
}

export interface Expense {
  id: string;
  entry_date: string;
  amount: number;
  category: ExpenseCategory;
  vehicle_id: string | null;
  garage_id: string | null;
  notes: string | null;
  created_at: string;
  vehicle?: Vehicle;
  garage?: Garage;
}

export interface MaintenanceLog {
  id: string;
  vehicle_id: string;
  service_type: ServiceType;
  service_date: string;
  next_service_date: string | null;
  cost: number;
  notes: string | null;
  created_at: string;
  vehicle?: Vehicle;
}

export interface GarageExpense {
  id: string;
  garage_id: string;
  entry_date: string;
  category: string;
  amount: number;
  notes: string | null;
  created_at: string;
  garage?: Garage;
}

export interface Loan {
  id: string;
  vehicle_id: string | null;
  lender_name: string;
  total_amount: number;
  installment_amount: number;
  start_date: string | null;
  end_date: string | null;
  created_at: string;
  vehicle?: Vehicle;
  installments?: LoanInstallment[];
}

export interface LoanInstallment {
  id: string;
  loan_id: string;
  payment_date: string;
  amount: number;
  notes: string | null;
  created_at: string;
}

export interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  message: string | null;
  due_date: string | null;
  is_read: boolean;
  ref_table: string | null;
  ref_id: string | null;
  created_at: string;
}
