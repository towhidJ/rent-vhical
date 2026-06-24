import { useMemo, useState } from "react";
import { Plus, CheckCheck } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { DataTable, type Column } from "@/components/shared/DataTable";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { RowActions } from "@/components/shared/RowActions";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { useList, useMutate } from "@/hooks/useCrud";
import { useAuth } from "@/contexts/AuthContext";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { Driver, Rental, Vehicle } from "@/types/db";
import { RentalForm } from "./RentalForm";

export function RentalsPage({ history }: { history?: boolean }) {
  const { hasRole } = useAuth();
  const canManage = hasRole("manager");
  const { data: rentals = [], isLoading } = useList<Rental>("rentals", {
    select: "*, vehicle:vehicles(*), driver:drivers(*)",
  });
  const { data: vehicles = [] } = useList<Vehicle>("vehicles");
  const { data: drivers = [] } = useList<Driver>("drivers");
  const { update, remove } = useMutate("rentals", "Rental");

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Rental | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [closeId, setCloseId] = useState<string | null>(null);

  const activeVehicleIds = useMemo(
    () => new Set(rentals.filter((r) => r.status === "active").map((r) => r.vehicle_id)),
    [rentals],
  );

  const filtered = history
    ? rentals
    : rentals.filter((r) => r.status === "active");

  const columns: Column<Rental>[] = [
    {
      key: "vehicle",
      header: "Vehicle",
      sortValue: (r) => r.vehicle?.vehicle_code ?? "",
      exportValue: (r) => r.vehicle?.vehicle_code ?? "",
      cell: (r) => (
        <div>
          <p className="font-medium">{r.vehicle?.vehicle_code ?? "—"}</p>
          <p className="text-xs text-muted-foreground">{r.vehicle?.name}</p>
        </div>
      ),
    },
    {
      key: "driver",
      header: "Driver",
      sortValue: (r) => r.driver?.name ?? "",
      exportValue: (r) => r.driver?.name ?? "",
      cell: (r) => <span>{r.driver?.name ?? "—"}</span>,
    },
    {
      key: "period",
      header: "Period",
      sortValue: (r) => r.start_date,
      exportValue: (r) => `${formatDate(r.start_date)} – ${r.end_date ? formatDate(r.end_date) : "ongoing"}`,
      cell: (r) => (
        <span className="text-sm">
          {formatDate(r.start_date)} → {r.end_date ? formatDate(r.end_date) : "—"}
        </span>
      ),
    },
    {
      key: "rent",
      header: "Daily Rent",
      sortValue: (r) => Number(r.daily_rent),
      exportValue: (r) => Number(r.daily_rent),
      cell: (r) => <span className="font-medium">{formatCurrency(r.daily_rent)}</span>,
    },
    {
      key: "advance",
      header: "Advance / Security",
      cell: (r) => (
        <span className="text-sm text-muted-foreground">
          {formatCurrency(r.advance_amount)} / {formatCurrency(r.security_amount)}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      sortValue: (r) => r.status,
      exportValue: (r) => r.status,
      cell: (r) => <StatusBadge status={r.status} />,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={history ? "Rental History" : "Active Rentals"}
        description={history ? "All rentals, active and closed." : "Currently active vehicle assignments."}
        actions={
          canManage && (
            <Button onClick={() => { setEditing(null); setFormOpen(true); }}>
              <Plus className="h-4 w-4" /> New Rental
            </Button>
          )
        }
      />

      <DataTable
        data={filtered}
        columns={columns}
        loading={isLoading}
        searchKeys={(r) => `${r.vehicle?.vehicle_code ?? ""} ${r.driver?.name ?? ""}`}
        searchPlaceholder="Search by vehicle or driver…"
        exportFilename={history ? "rental-history" : "active-rentals"}
        emptyMessage={history ? "No rentals recorded." : "No active rentals."}
        actions={
          canManage
            ? (r) => (
                <div className="flex items-center justify-end gap-1">
                  {r.status === "active" && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setCloseId(r.id)}
                      title="Close rental"
                    >
                      <CheckCheck className="h-4 w-4" /> Close
                    </Button>
                  )}
                  <RowActions
                    onEdit={() => { setEditing(r); setFormOpen(true); }}
                    onDelete={() => setDeleteId(r.id)}
                  />
                </div>
              )
            : undefined
        }
      />

      <RentalForm
        open={formOpen}
        onOpenChange={setFormOpen}
        rental={editing}
        vehicles={vehicles}
        drivers={drivers}
        activeVehicleIds={activeVehicleIds}
      />

      <ConfirmDialog
        open={!!deleteId}
        onOpenChange={(o) => !o && setDeleteId(null)}
        title="Delete rental?"
        description="This also removes its rent collections."
        loading={remove.isPending}
        onConfirm={async () => {
          if (deleteId) await remove.mutateAsync(deleteId);
          setDeleteId(null);
        }}
      />

      <ConfirmDialog
        open={!!closeId}
        onOpenChange={(o) => !o && setCloseId(null)}
        title="Close this rental?"
        description="The vehicle becomes available for new rentals."
        confirmLabel="Close rental"
        loading={update.isPending}
        onConfirm={async () => {
          if (closeId)
            await update.mutateAsync({
              id: closeId,
              values: { status: "closed", end_date: new Date().toISOString().slice(0, 10) },
            });
          setCloseId(null);
        }}
      />
    </div>
  );
}
