import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useEffect, useState } from "react";
import { Plus, TrendingUp } from "lucide-react";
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
import { INCOME_CATEGORIES, labelOf } from "@/lib/constants";
import { formatCurrency, formatDate, todayISO } from "@/lib/utils";
import type { Income, Vehicle } from "@/types/db";

const schema = z.object({
  entry_date: z.string().min(1, "Required"),
  amount: z.coerce.number().min(0),
  category: z.enum(["daily_rent", "vehicle_sale", "other"]),
  vehicle_id: z.string().optional(),
  notes: z.string().optional(),
});
type FormValues = z.input<typeof schema>;

export function IncomePage() {
  const { hasRole } = useAuth();
  const canManage = hasRole("accountant");
  const { data: income = [], isLoading } = useList<Income>("income", {
    select: "*, vehicle:vehicles(*)",
    orderBy: "entry_date",
  });
  const { data: vehicles = [] } = useList<Vehicle>("vehicles");
  const { create, update, remove } = useMutate("income", "Income");

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Income | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const { register, handleSubmit, reset, setValue, watch, formState: { errors } } =
    useForm<FormValues>({ resolver: zodResolver(schema) });

  useEffect(() => {
    if (open) {
      reset(
        editing
          ? ({ ...editing } as unknown as FormValues)
          : ({ entry_date: todayISO(), category: "daily_rent", amount: 0 } as unknown as FormValues),
      );
    }
  }, [open, editing, reset]);

  const total = income.reduce((s, i) => s + Number(i.amount), 0);

  async function onSubmit(values: FormValues) {
    const payload = { ...values, vehicle_id: values.vehicle_id || null };
    if (editing) await update.mutateAsync({ id: editing.id, values: payload });
    else await create.mutateAsync(payload);
    setOpen(false);
  }

  const columns: Column<Income>[] = [
    { key: "date", header: "Date", sortValue: (r) => r.entry_date, exportValue: (r) => formatDate(r.entry_date), cell: (r) => formatDate(r.entry_date) },
    { key: "category", header: "Category", sortValue: (r) => r.category, exportValue: (r) => labelOf(INCOME_CATEGORIES, r.category), cell: (r) => <Badge variant="secondary">{labelOf(INCOME_CATEGORIES, r.category)}</Badge> },
    { key: "vehicle", header: "Vehicle", sortValue: (r) => r.vehicle?.vehicle_code ?? "", cell: (r) => r.vehicle?.vehicle_code ?? "—" },
    { key: "amount", header: "Amount", sortValue: (r) => Number(r.amount), exportValue: (r) => Number(r.amount), cell: (r) => <span className="font-medium text-success">{formatCurrency(r.amount)}</span> },
    { key: "notes", header: "Notes", cell: (r) => <span className="text-sm text-muted-foreground">{r.notes ?? "—"}</span> },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Income"
        description="Record all business income."
        actions={canManage && <Button onClick={() => { setEditing(null); setOpen(true); }}><Plus className="h-4 w-4" /> Add Income</Button>}
      />
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard title="Total Income (all time)" value={formatCurrency(total)} icon={TrendingUp} accent="success" />
      </div>
      <DataTable
        data={income}
        columns={columns}
        loading={isLoading}
        searchKeys={(r) => `${r.category} ${r.vehicle?.vehicle_code ?? ""} ${r.notes ?? ""}`}
        exportFilename="income"
        emptyMessage="No income recorded yet."
        actions={canManage ? (r) => <RowActions onEdit={() => { setEditing(r); setOpen(true); }} onDelete={() => setDeleteId(r.id)} /> : undefined}
      />

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editing ? "Edit Income" : "Add Income"}</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Date" required error={errors.entry_date?.message}>
                <Input type="date" {...register("entry_date")} />
              </Field>
              <Field label="Amount" required error={errors.amount?.message}>
                <Input type="number" step="0.01" {...register("amount")} />
              </Field>
              <Field label="Category" required>
                <Select value={watch("category")} onValueChange={(v) => setValue("category", v as FormValues["category"])}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{INCOME_CATEGORIES.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent>
                </Select>
              </Field>
              <Field label="Vehicle (optional)">
                <Select value={watch("vehicle_id") ?? ""} onValueChange={(v) => setValue("vehicle_id", v)}>
                  <SelectTrigger><SelectValue placeholder="None" /></SelectTrigger>
                  <SelectContent>{vehicles.map((v) => <SelectItem key={v.id} value={v.id}>{v.vehicle_code}</SelectItem>)}</SelectContent>
                </Select>
              </Field>
            </div>
            <Field label="Notes"><Textarea {...register("notes")} rows={2} /></Field>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={create.isPending || update.isPending}>{editing ? "Save" : "Add"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog open={!!deleteId} onOpenChange={(o) => !o && setDeleteId(null)} title="Delete income?" loading={remove.isPending}
        onConfirm={async () => { if (deleteId) await remove.mutateAsync(deleteId); setDeleteId(null); }} />
    </div>
  );
}
