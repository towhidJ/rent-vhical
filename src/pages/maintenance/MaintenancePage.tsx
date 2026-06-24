import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useEffect, useState } from "react";
import { Plus, Wrench } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatCard } from "@/components/shared/StatCard";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Field } from "@/components/shared/Field";
import { DataTable, type Column } from "@/components/shared/DataTable";
import { RowActions } from "@/components/shared/RowActions";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { useList, useMutate } from "@/hooks/useCrud";
import { useAuth } from "@/contexts/AuthContext";
import { SERVICE_TYPES, labelOf } from "@/lib/constants";
import { formatCurrency, formatDate, daysUntil, todayISO } from "@/lib/utils";
import type { MaintenanceLog, Vehicle } from "@/types/db";

const schema = z.object({
  vehicle_id: z.string().min(1, "Required"),
  service_type: z.enum(["engine_oil_change", "tire_change", "brake_service", "battery_replacement", "general_service", "engine_work"]),
  service_date: z.string().min(1, "Required"),
  next_service_date: z.string().optional(),
  cost: z.coerce.number().min(0),
  notes: z.string().optional(),
});
type FormValues = z.input<typeof schema>;

export function MaintenancePage() {
  const { hasRole } = useAuth();
  const canManage = hasRole("manager");
  const { data: logs = [], isLoading } = useList<MaintenanceLog>("maintenance_logs", {
    select: "*, vehicle:vehicles(*)",
    orderBy: "service_date",
  });
  const { data: vehicles = [] } = useList<Vehicle>("vehicles");
  const { create, update, remove } = useMutate("maintenance_logs", "Maintenance");

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<MaintenanceLog | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const { register, handleSubmit, reset, setValue, watch, formState: { errors } } =
    useForm<FormValues>({ resolver: zodResolver(schema) });

  useEffect(() => {
    if (open) {
      reset(
        editing
          ? ({ ...editing } as unknown as FormValues)
          : ({ service_date: todayISO(), service_type: "general_service", cost: 0 } as unknown as FormValues),
      );
    }
  }, [open, editing, reset]);

  const totalCost = logs.reduce((s, l) => s + Number(l.cost), 0);
  const dueSoon = logs.filter((l) => {
    const d = daysUntil(l.next_service_date);
    return d !== null && d <= 7;
  }).length;

  async function onSubmit(values: FormValues) {
    const payload = { ...values, next_service_date: values.next_service_date || null };
    if (editing) await update.mutateAsync({ id: editing.id, values: payload });
    else await create.mutateAsync(payload);
    setOpen(false);
  }

  const columns: Column<MaintenanceLog>[] = [
    { key: "vehicle", header: "Vehicle", sortValue: (r) => r.vehicle?.vehicle_code ?? "", exportValue: (r) => r.vehicle?.vehicle_code ?? "", cell: (r) => r.vehicle?.vehicle_code ?? "—" },
    { key: "service", header: "Service", sortValue: (r) => r.service_type, exportValue: (r) => labelOf(SERVICE_TYPES, r.service_type), cell: (r) => <Badge variant="secondary">{labelOf(SERVICE_TYPES, r.service_type)}</Badge> },
    { key: "date", header: "Service Date", sortValue: (r) => r.service_date, exportValue: (r) => formatDate(r.service_date), cell: (r) => formatDate(r.service_date) },
    {
      key: "next",
      header: "Next Service",
      sortValue: (r) => r.next_service_date ?? "",
      exportValue: (r) => formatDate(r.next_service_date),
      cell: (r) => {
        const d = daysUntil(r.next_service_date);
        if (!r.next_service_date) return <span className="text-muted-foreground">—</span>;
        return (
          <div className="flex flex-col">
            <span className="text-sm">{formatDate(r.next_service_date)}</span>
            {d !== null && d <= 7 && (
              <Badge variant={d < 0 ? "destructive" : "warning"} className="mt-0.5 w-fit">
                {d < 0 ? "Overdue" : `${d}d`}
              </Badge>
            )}
          </div>
        );
      },
    },
    { key: "cost", header: "Cost", sortValue: (r) => Number(r.cost), exportValue: (r) => Number(r.cost), cell: (r) => <span className="font-medium">{formatCurrency(r.cost)}</span> },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Maintenance"
        description="Servicing history and upcoming reminders."
        actions={canManage && <Button onClick={() => { setEditing(null); setOpen(true); }}><Plus className="h-4 w-4" /> Log Service</Button>}
      />
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard title="Total Maintenance Cost" value={formatCurrency(totalCost)} icon={Wrench} accent="warning" />
        <StatCard title="Service Due (≤7 days)" value={dueSoon} icon={Wrench} accent="destructive" />
      </div>
      <DataTable
        data={logs}
        columns={columns}
        loading={isLoading}
        searchKeys={(r) => `${r.vehicle?.vehicle_code ?? ""} ${r.service_type} ${r.notes ?? ""}`}
        exportFilename="maintenance"
        emptyMessage="No maintenance logged yet."
        actions={canManage ? (r) => <RowActions onEdit={() => { setEditing(r); setOpen(true); }} onDelete={() => setDeleteId(r.id)} /> : undefined}
      />

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editing ? "Edit Service" : "Log Service"}</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <Field label="Vehicle" required error={errors.vehicle_id?.message}>
              <Select value={watch("vehicle_id")} onValueChange={(v) => setValue("vehicle_id", v)}>
                <SelectTrigger><SelectValue placeholder="Select vehicle" /></SelectTrigger>
                <SelectContent>{vehicles.map((v) => <SelectItem key={v.id} value={v.id}>{v.vehicle_code} — {v.name}</SelectItem>)}</SelectContent>
              </Select>
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Service Type" required>
                <Select value={watch("service_type")} onValueChange={(v) => setValue("service_type", v as FormValues["service_type"])}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{SERVICE_TYPES.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent>
                </Select>
              </Field>
              <Field label="Cost" required error={errors.cost?.message}>
                <Input type="number" step="0.01" {...register("cost")} />
              </Field>
              <Field label="Service Date" required error={errors.service_date?.message}>
                <Input type="date" {...register("service_date")} />
              </Field>
              <Field label="Next Service Date">
                <Input type="date" {...register("next_service_date")} />
              </Field>
            </div>
            <Field label="Notes"><Textarea {...register("notes")} rows={2} /></Field>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={create.isPending || update.isPending}>{editing ? "Save" : "Log"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog open={!!deleteId} onOpenChange={(o) => !o && setDeleteId(null)} title="Delete maintenance log?" loading={remove.isPending}
        onConfirm={async () => { if (deleteId) await remove.mutateAsync(deleteId); setDeleteId(null); }} />
    </div>
  );
}
