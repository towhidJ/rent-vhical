import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { DataTable, type Column } from "@/components/shared/DataTable";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { RowActions } from "@/components/shared/RowActions";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { useList, useMutate } from "@/hooks/useCrud";
import { formatCurrency, formatDate, daysUntil, initials } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import type { Driver } from "@/types/db";
import { DriverForm } from "./DriverForm";

export function DriversPage({ openCreate }: { openCreate?: boolean }) {
  const { hasRole } = useAuth();
  const canManage = hasRole("manager");
  const { data: drivers = [], isLoading } = useList<Driver>("drivers");
  const { remove } = useMutate("drivers", "Driver");

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Driver | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  useEffect(() => {
    if (openCreate) {
      setEditing(null);
      setFormOpen(true);
    }
  }, [openCreate]);

  const columns: Column<Driver>[] = [
    {
      key: "name",
      header: "Driver",
      sortValue: (r) => r.name,
      exportValue: (r) => r.name,
      cell: (r) => (
        <div className="flex items-center gap-3">
          <Avatar>
            <AvatarImage src={r.photo_url ?? undefined} />
            <AvatarFallback>{initials(r.name)}</AvatarFallback>
          </Avatar>
          <div>
            <p className="font-medium">{r.name}</p>
            <p className="text-xs text-muted-foreground">{r.mobile ?? "—"}</p>
          </div>
        </div>
      ),
    },
    {
      key: "nid",
      header: "NID",
      sortValue: (r) => r.nid_number ?? "",
      cell: (r) => <span className="text-sm">{r.nid_number ?? "—"}</span>,
    },
    {
      key: "license",
      header: "License",
      sortValue: (r) => r.license_expiry ?? "",
      exportValue: (r) => `${r.license_number ?? ""} (${formatDate(r.license_expiry)})`,
      cell: (r) => {
        const days = daysUntil(r.license_expiry);
        return (
          <div className="flex flex-col">
            <span className="text-sm">{r.license_number ?? "—"}</span>
            {r.license_expiry && (
              <Badge
                variant={days !== null && days < 0 ? "destructive" : days !== null && days <= 30 ? "warning" : "secondary"}
                className="mt-0.5 w-fit"
              >
                {formatDate(r.license_expiry)}
              </Badge>
            )}
          </div>
        );
      },
    },
    {
      key: "deposit",
      header: "Security",
      sortValue: (r) => Number(r.security_deposit),
      exportValue: (r) => Number(r.security_deposit),
      cell: (r) => <span className="text-sm">{formatCurrency(r.security_deposit)}</span>,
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
        title="Drivers"
        description="Driver profiles, licenses and security deposits."
        actions={
          canManage && (
            <Button onClick={() => { setEditing(null); setFormOpen(true); }}>
              <Plus className="h-4 w-4" /> Add Driver
            </Button>
          )
        }
      />

      <DataTable
        data={drivers}
        columns={columns}
        loading={isLoading}
        searchKeys={(r) => `${r.name} ${r.mobile ?? ""} ${r.nid_number ?? ""} ${r.license_number ?? ""}`}
        searchPlaceholder="Search by name, mobile, NID…"
        exportFilename="drivers"
        emptyMessage="No drivers yet. Add your first driver."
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

      <DriverForm open={formOpen} onOpenChange={setFormOpen} driver={editing} />

      <ConfirmDialog
        open={!!deleteId}
        onOpenChange={(o) => !o && setDeleteId(null)}
        title="Delete driver?"
        loading={remove.isPending}
        onConfirm={async () => {
          if (deleteId) await remove.mutateAsync(deleteId);
          setDeleteId(null);
        }}
      />
    </div>
  );
}
