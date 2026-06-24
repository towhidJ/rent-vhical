import {
  LayoutDashboard,
  Car,
  Users,
  ClipboardList,
  Wallet,
  Wrench,
  Warehouse,
  Landmark,
  FileBarChart,
  Settings,
  type LucideIcon,
} from "lucide-react";
import type { UserRole } from "@/types/db";

export interface NavItem {
  label: string;
  to?: string;
  icon: LucideIcon;
  /** roles allowed to see this; undefined = everyone */
  roles?: UserRole[];
  children?: { label: string; to: string }[];
}

export const NAV: NavItem[] = [
  { label: "Dashboard", to: "/", icon: LayoutDashboard },
  {
    label: "Vehicles",
    icon: Car,
    children: [
      { label: "Vehicle List", to: "/vehicles" },
      { label: "Add Vehicle", to: "/vehicles/new" },
    ],
  },
  {
    label: "Drivers",
    icon: Users,
    children: [
      { label: "Driver List", to: "/drivers" },
      { label: "Add Driver", to: "/drivers/new" },
    ],
  },
  {
    label: "Rentals",
    icon: ClipboardList,
    children: [
      { label: "Active Rentals", to: "/rentals" },
      { label: "Rental History", to: "/rentals/history" },
    ],
  },
  { label: "Collections", to: "/collections", icon: Wallet },
  {
    label: "Finance",
    icon: Landmark,
    roles: ["accountant"],
    children: [
      { label: "Income", to: "/income" },
      { label: "Expenses", to: "/expenses" },
    ],
  },
  { label: "Maintenance", to: "/maintenance", icon: Wrench },
  { label: "Garage", to: "/garages", icon: Warehouse },
  { label: "Loans", to: "/loans", icon: Landmark },
  { label: "Reports", to: "/reports", icon: FileBarChart },
  { label: "Settings", to: "/settings", icon: Settings, roles: ["super_admin"] },
];
