import { Badge } from "@/components/ui/badge";
import { humanize } from "@/lib/utils";
import type { VehicleStatus, DriverStatus, RentalStatus } from "@/types/db";

type AnyStatus = VehicleStatus | DriverStatus | RentalStatus;

const variantMap: Record<string, "default" | "success" | "warning" | "destructive" | "secondary"> = {
  active: "success",
  on_rent: "default",
  maintenance: "warning",
  garage: "secondary",
  sold: "secondary",
  blacklisted: "destructive",
  inactive: "secondary",
  closed: "secondary",
};

export function StatusBadge({ status }: { status: AnyStatus }) {
  return <Badge variant={variantMap[status] ?? "secondary"}>{humanize(status)}</Badge>;
}
