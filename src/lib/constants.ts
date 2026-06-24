/** Static option lists + label maps used across forms and tables. */
import type {
  ExpenseCategory,
  IncomeCategory,
  PaymentMethod,
  ServiceType,
  VehicleStatus,
  VehicleType,
  DriverStatus,
} from "@/types/db";

export interface Option<T = string> {
  value: T;
  label: string;
}

export const VEHICLE_TYPES: Option<VehicleType>[] = [
  { value: "cng", label: "CNG" },
  { value: "auto_rickshaw", label: "Auto Rickshaw" },
  { value: "mini_truck", label: "Mini Truck" },
  { value: "pickup", label: "Pickup" },
  { value: "covered_van", label: "Covered Van" },
  { value: "private", label: "Private" },
];

export const VEHICLE_STATUSES: Option<VehicleStatus>[] = [
  { value: "active", label: "Active" },
  { value: "on_rent", label: "On Rent" },
  { value: "maintenance", label: "Maintenance" },
  { value: "garage", label: "Garage" },
  { value: "sold", label: "Sold" },
];

export const DRIVER_STATUSES: Option<DriverStatus>[] = [
  { value: "active", label: "Active" },
  { value: "blacklisted", label: "Blacklisted" },
  { value: "inactive", label: "Inactive" },
];

export const PAYMENT_METHODS: Option<PaymentMethod>[] = [
  { value: "cash", label: "Cash" },
  { value: "bank", label: "Bank" },
  { value: "mobile_banking", label: "Mobile Banking" },
];

export const INCOME_CATEGORIES: Option<IncomeCategory>[] = [
  { value: "daily_rent", label: "Daily Rent" },
  { value: "vehicle_sale", label: "Vehicle Sale" },
  { value: "other", label: "Other Income" },
];

export const EXPENSE_CATEGORIES: Option<ExpenseCategory>[] = [
  { value: "fuel", label: "Fuel" },
  { value: "engine_oil", label: "Engine Oil" },
  { value: "tire", label: "Tire" },
  { value: "battery", label: "Battery" },
  { value: "repair", label: "Repair" },
  { value: "maintenance", label: "Maintenance" },
  { value: "tax_token", label: "Tax Token" },
  { value: "fitness", label: "Fitness" },
  { value: "insurance", label: "Insurance" },
  { value: "route_permit", label: "Route Permit" },
  { value: "garage_rent", label: "Garage Rent" },
  { value: "staff_salary", label: "Staff Salary" },
  { value: "utility_bills", label: "Utility Bills" },
  { value: "miscellaneous", label: "Miscellaneous" },
];

export const SERVICE_TYPES: Option<ServiceType>[] = [
  { value: "engine_oil_change", label: "Engine Oil Change" },
  { value: "tire_change", label: "Tire Change" },
  { value: "brake_service", label: "Brake Service" },
  { value: "battery_replacement", label: "Battery Replacement" },
  { value: "general_service", label: "General Service" },
  { value: "engine_work", label: "Engine Work" },
];

export const GARAGE_EXPENSE_CATEGORIES: Option[] = [
  { value: "rent", label: "Rent" },
  { value: "electricity", label: "Electricity" },
  { value: "security", label: "Security" },
  { value: "staff_salary", label: "Staff Salary" },
];

export function labelOf<T extends string>(opts: Option<T>[], value: T | null | undefined): string {
  return opts.find((o) => o.value === value)?.label ?? "—";
}
