import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useEffect, useState } from "react";
import { Plus, TrendingDown } from "lucide-react";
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
import { EXPENSE_CATEGORIES, labelOf } from "@/lib/constants";
import { formatCurrency, formatDate, todayISO } from "@/lib/utils";
import type { Expense, Garage, Vehicle } from "@/types/db";

const EXP_VALUES = EXPENSE_CATEGORIES.map((c) => c.value) as [string, ...string[]];

const schema = z.object({
  entry_date: z.string().min(1, "Required"),
  amount: z.coerce.number().min(0),
  category: z.enum(EXP_VALUES),
  vehicle_id: z.string().optional(),
  garage_id: z.string().optional(),
  notes: z.string().optional(),
});
type FormValues = z.input<typeof schema>;

export function ExpensesPage() {
  const { hasRole } = useAuth();
  const canManage = hasRole("accountant");
  const { data: expenses = [], isLoading } = useList<Expense>("expenses", {
    select: "*, vehicle:vehicles(*), garage:garages(*)",
    orderBy: "entry_date",
  });
  const { data: vehicles = [] } = useList<Vehicle>("vehicles");
  const { data: garages = [] } = useList<Garage>("garages", { orderBy: "name", ascending: true });
  const { create, update, remove } = useMutate("expenses", "Expense");

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Expense | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const { register, handleSubmit, reset, setValue, watch, formState: { errors } } =
    useForm<FormValues>({ resolver: zodResolver(schema) });

  useEffect(() => {
    if (open) {
      reset(
        editing
          ? ({ ...editing } as unknown as FormValues)
          : ({ entry_date: todayISO(), category: "fuel", amount: 0 } as unknown as FormValues),
      );
    }
  }, [open, editing, reset]);

  const total = expenses.reduce((s, e) => s + Number(e.amount), 0);

  async function onSubmit(values: FormValues) {
    const payload = {
      ...values,
      vehicle_id: values.vehicle_id || null,
      garage_id: values.garage_id || null,
    };
    if (editing) await update.mutateAsync({ id: editing.id, values: payload });
    else await create.mutateAsync(payload);
    setOpen(false);
  }

  const columns: Column<Expense>[] = [
    { key: "date", header: "Date", sortValue: (r) => r.entry_date, exportValue: (r) => formatDate(r.entry_date), cell: (r) => formatDate(r.entry_date) },
    { key: "category", header: "Category", sortValue: (r) => r.category, exportValue: (r) => labelOf(EXPENSE_CATEGORIES, r.category), cell: (r) => <Badge variant="secondary">{labelOf(EXPENSE_CATEGORIES, r.category)}</Badge> },
    { key: "vehicle", header: "Vehicle", sortValue: (r) => r.vehicle?.vehicle_code ?? "", cell: (r) => r.vehicle?.vehicle_code ?? "—" },
    { key: "amount", header: "Amount", sortValue: (r) => Number(r.amount), exportValue: (r) => Number(r.amount), cell: (r) => <span className="font-medium text-destructive">{formatCurrency(r.amount)}</span> },
    { key: "notes", header: "Notes", cell: (r) => <span className="text-sm text-muted-foreground">{r.notes ?? "—"}</span> },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Expenses"
        description="Vehicle, government, garage and business expenses."
        actions={canManage && <Button onClick={() => { setEditing(null); setOpen(true); }}><Plus className="h-4 w-4" /> Add Expense</Button>}
      />
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard title="Total Expense (all time)" value={formatCurrency(total)} icon={TrendingDown} accent="destructive" />
      </div>
      <DataTable
        data={expenses}
        columns={columns}
        loading={isLoading}
        searchKeys={(r) => `${r.category} ${r.vehicle?.vehicle_code ?? ""} ${r.notes ?? ""}`}
        exportFilename="expenses"
        emptyMessage="No expenses recorded yet."
        actions={canManage ? (r) => <RowActions onEdit={() => { setEditing(r); setOpen(true); }} onDelete={() => setDeleteId(r.id)} /> : undefined}
      />

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editing ? "Edit Expense" : "Add Expense"}</DialogTitle></DialogHeader>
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
                  <SelectContent>{EXPENSE_CATEGORIES.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent>
                </Select>
              </Field>
              <Field label="Vehicle (optional)">
                <Select value={watch("vehicle_id") ?? ""} onValueChange={(v) => setValue("vehicle_id", v)}>
                  <SelectTrigger><SelectValue placeholder="None" /></SelectTrigger>
                  <SelectContent>{vehicles.map((v) => <SelectItem key={v.id} value={v.id}>{v.vehicle_code}</SelectItem>)}</SelectContent>
                </Select>
              </Field>
              <Field label="Garage (optional)">
                <Select value={watch("garage_id") ?? ""} onValueChange={(v) => setValue("garage_id", v)}>
                  <SelectTrigger><SelectValue placeholder="None" /></SelectTrigger>
                  <SelectContent>{garages.map((g) => <SelectItem key={g.id} value={g.id}>{g.name}</SelectItem>)}</SelectContent>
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

      <ConfirmDialog open={!!deleteId} onOpenChange={(o) => !o && setDeleteId(null)} title="Delete expense?" loading={remove.isPending}
        onConfirm={async () => { if (deleteId) await remove.mutateAsync(deleteId); setDeleteId(null); }} />
    </div>
  );
}
