import { useMemo, useState } from "react";
import {
  startOfMonth,
  endOfMonth,
  isWithinInterval,
  parseISO,
} from "date-fns";
import { Plus, Wallet, CalendarDays, AlertTriangle } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatCard } from "@/components/shared/StatCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DataTable, type Column } from "@/components/shared/DataTable";
import { RowActions } from "@/components/shared/RowActions";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { useList, useMutate } from "@/hooks/useCrud";
import { useAuth } from "@/contexts/AuthContext";
import { formatCurrency, formatDate, humanize, todayISO } from "@/lib/utils";
import type { Rental, RentCollection } from "@/types/db";
import { CollectionForm } from "./CollectionForm";

export function CollectionsPage() {
  const { hasRole } = useAuth();
  const canManage = hasRole("manager");
  const { data: collections = [], isLoading } = useList<RentCollection>("rent_collections", {
    select: "*, rental:rentals(*, vehicle:vehicles(*), driver:drivers(*))",
    orderBy: "collection_date",
  });
  const { data: rentals = [] } = useList<Rental>("rentals", {
    select: "*, vehicle:vehicles(*), driver:drivers(*)",
  });
  const { remove } = useMutate("rent_collections", "Collection");

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<RentCollection | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const activeRentals = rentals.filter((r) => r.status === "active");

  const summary = useMemo(() => {
    const today = todayISO();
    const now = new Date();
    const ms = startOfMonth(now);
    const me = endOfMonth(now);
    const todayTotal = collections
      .filter((c) => c.collection_date === today)
      .reduce((s, c) => s + Number(c.amount), 0);
    const monthTotal = collections
      .filter((c) => isWithinInterval(parseISO(c.collection_date), { start: ms, end: me }))
      .reduce((s, c) => s + Number(c.amount), 0);
    const expectedToday = activeRentals.reduce((s, r) => s + Number(r.daily_rent), 0);
    const due = Math.max(0, expectedToday - todayTotal);
    return { todayTotal, monthTotal, due };
  }, [collections, activeRentals]);

  const columns: Column<RentCollection>[] = [
    {
      key: "date",
      header: "Date",
      sortValue: (r) => r.collection_date,
      exportValue: (r) => formatDate(r.collection_date),
      cell: (r) => <span className="text-sm">{formatDate(r.collection_date)}</span>,
    },
    {
      key: "vehicle",
      header: "Vehicle",
      sortValue: (r) => r.rental?.vehicle?.vehicle_code ?? "",
      exportValue: (r) => r.rental?.vehicle?.vehicle_code ?? "",
      cell: (r) => <span>{r.rental?.vehicle?.vehicle_code ?? "—"}</span>,
    },
    {
      key: "driver",
      header: "Driver",
      sortValue: (r) => r.rental?.driver?.name ?? "",
      exportValue: (r) => r.rental?.driver?.name ?? "",
      cell: (r) => <span>{r.rental?.driver?.name ?? "—"}</span>,
    },
    {
      key: "amount",
      header: "Amount",
      sortValue: (r) => Number(r.amount),
      exportValue: (r) => Number(r.amount),
      cell: (r) => <span className="font-medium text-success">{formatCurrency(r.amount)}</span>,
    },
    {
      key: "method",
      header: "Method",
      sortValue: (r) => r.payment_method,
      exportValue: (r) => humanize(r.payment_method),
      cell: (r) => <Badge variant="secondary">{humanize(r.payment_method)}</Badge>,
    },
    {
      key: "notes",
      header: "Notes",
      cell: (r) => <span className="text-sm text-muted-foreground">{r.notes ?? "—"}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Daily Collections"
        description="Track rent collected from drivers."
        actions={
          canManage && (
            <Button onClick={() => { setEditing(null); setFormOpen(true); }}>
              <Plus className="h-4 w-4" /> Record Collection
            </Button>
          )
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard title="Today's Collection" value={formatCurrency(summary.todayTotal)} icon={Wallet} accent="success" />
        <StatCard title="Monthly Collection" value={formatCurrency(summary.monthTotal)} icon={CalendarDays} />
        <StatCard title="Today's Due" value={formatCurrency(summary.due)} icon={AlertTriangle} accent="destructive" />
      </div>

      <DataTable
        data={collections}
        columns={columns}
        loading={isLoading}
        searchKeys={(r) => `${r.rental?.vehicle?.vehicle_code ?? ""} ${r.rental?.driver?.name ?? ""} ${r.collection_date}`}
        searchPlaceholder="Search by vehicle, driver, date…"
        exportFilename="collections"
        emptyMessage="No collections recorded yet."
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

      <CollectionForm
        open={formOpen}
        onOpenChange={setFormOpen}
        collection={editing}
        rentals={activeRentals}
      />

      <ConfirmDialog
        open={!!deleteId}
        onOpenChange={(o) => !o && setDeleteId(null)}
        title="Delete collection?"
        loading={remove.isPending}
        onConfirm={async () => {
          if (deleteId) await remove.mutateAsync(deleteId);
          setDeleteId(null);
        }}
      />
    </div>
  );
}
