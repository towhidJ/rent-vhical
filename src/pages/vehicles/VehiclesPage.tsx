import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DataTable, type Column } from "@/components/shared/DataTable";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { RowActions } from "@/components/shared/RowActions";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { useList, useMutate } from "@/hooks/useCrud";
import { labelOf, VEHICLE_TYPES } from "@/lib/constants";
import { formatCurrency, formatDate, daysUntil } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import type { Garage, Vehicle } from "@/types/db";
import { VehicleForm } from "./VehicleForm";

function ExpiryCell({ date }: { date: string | null }) {
  const days = daysUntil(date);
  if (!date) return <span className="text-muted-foreground">—</span>;
  const variant = days === null ? "secondary" : days < 0 ? "destructive" : days <= 30 ? "warning" : "secondary";
  return (
    <div className="flex flex-col">
      <span className="text-sm">{formatDate(date)}</span>
      {days !== null && days <= 30 && (
        <Badge variant={variant} className="mt-0.5 w-fit">
          {days < 0 ? "Expired" : `${days}d`}
        </Badge>
      )}
    </div>
  );
}

export function VehiclesPage({ openCreate }: { openCreate?: boolean }) {
  const { hasRole } = useAuth();
  const canManage = hasRole("manager");
  const { data: vehicles = [], isLoading } = useList<Vehicle>("vehicles");
  const { data: garages = [] } = useList<Garage>("garages", { orderBy: "name", ascending: true });
  const { remove } = useMutate("vehicles", "Vehicle");

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Vehicle | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  useEffect(() => {
    if (openCreate) {
      setEditing(null);
      setFormOpen(true);
    }
  }, [openCreate]);

  const columns: Column<Vehicle>[] = [
    {
      key: "code",
      header: "Vehicle",
      sortValue: (r) => r.vehicle_code,
      exportValue: (r) => r.vehicle_code,
      cell: (r) => (
        <div className="flex items-center gap-3">
          {r.image_url ? (
            <img src={r.image_url} alt="" className="h-9 w-9 rounded-md object-cover" />
          ) : (
            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-muted text-xs font-medium">
              {r.vehicle_code.slice(-2)}
            </div>
          )}
          <div>
            <p className="font-medium">{r.vehicle_code}</p>
            <p className="text-xs text-muted-foreground">{r.name}</p>
          </div>
        </div>
      ),
    },
    {
      key: "type",
      header: "Type",
      sortValue: (r) => r.vehicle_type,
      exportValue: (r) => labelOf(VEHICLE_TYPES, r.vehicle_type),
      cell: (r) => <span>{labelOf(VEHICLE_TYPES, r.vehicle_type)}</span>,
    },
    {
      key: "reg",
      header: "Registration",
      sortValue: (r) => r.registration_number ?? "",
      cell: (r) => <span className="text-sm">{r.registration_number ?? "—"}</span>,
    },
    {
      key: "status",
      header: "Status",
      sortValue: (r) => r.status,
      exportValue: (r) => r.status,
      cell: (r) => <StatusBadge status={r.status} />,
    },
    {
      key: "tax",
      header: "Tax Token",
      sortValue: (r) => r.tax_token_expiry ?? "",
      exportValue: (r) => formatDate(r.tax_token_expiry),
      cell: (r) => <ExpiryCell date={r.tax_token_expiry} />,
    },
    {
      key: "fitness",
      header: "Fitness",
      sortValue: (r) => r.fitness_expiry ?? "",
      exportValue: (r) => formatDate(r.fitness_expiry),
      cell: (r) => <ExpiryCell date={r.fitness_expiry} />,
    },
    {
      key: "price",
      header: "Purchase",
      sortValue: (r) => Number(r.purchase_price ?? 0),
      exportValue: (r) => Number(r.purchase_price ?? 0),
      cell: (r) => <span className="text-sm">{formatCurrency(r.purchase_price)}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Vehicles"
        description="Manage your fleet, documents and statuses."
        actions={
          canManage && (
            <Button onClick={() => { setEditing(null); setFormOpen(true); }}>
              <Plus className="h-4 w-4" /> Add Vehicle
            </Button>
          )
        }
      />

      <DataTable
        data={vehicles}
        columns={columns}
        loading={isLoading}
        searchKeys={(r) =>
          `${r.vehicle_code} ${r.name} ${r.registration_number ?? ""} ${r.vehicle_type}`
        }
        searchPlaceholder="Search by code, name, registration…"
        exportFilename="vehicles"
        emptyMessage="No vehicles yet. Add your first vehicle."
        actions={
          canManage
            ? (r) => (
                <RowActions
                  onEdit={() => { setEditing(r); setFormOpen(true); }}
                  onDelete={() => setDeleteId(r.id)}
                />
              )
            : undefined
        }
      />

      <VehicleForm
        open={formOpen}
        onOpenChange={setFormOpen}
        vehicle={editing}
        garages={garages}
      />

      <ConfirmDialog
        open={!!deleteId}
        onOpenChange={(o) => !o && setDeleteId(null)}
        title="Delete vehicle?"
        description="This also removes related rentals, collections and documents."
        loading={remove.isPending}
        onConfirm={async () => {
          if (deleteId) await remove.mutateAsync(deleteId);
          setDeleteId(null);
        }}
      />
    </div>
  );
}
