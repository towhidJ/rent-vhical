import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useEffect, useState } from "react";
import { Plus, Warehouse } from "lucide-react";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Field } from "@/components/shared/Field";
import { DataTable, type Column } from "@/components/shared/DataTable";
import { RowActions } from "@/components/shared/RowActions";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { useList, useMutate } from "@/hooks/useCrud";
import { useAuth } from "@/contexts/AuthContext";
import { GARAGE_EXPENSE_CATEGORIES, labelOf } from "@/lib/constants";
import { formatCurrency, formatDate, humanize, todayISO } from "@/lib/utils";
import type { Garage, GarageExpense } from "@/types/db";

const garageSchema = z.object({
  name: z.string().min(1, "Required"),
  address: z.string().optional(),
  monthly_rent: z.coerce.number().min(0),
});
type GarageValues = z.input<typeof garageSchema>;

const expenseSchema = z.object({
  garage_id: z.string().min(1, "Required"),
  entry_date: z.string().min(1, "Required"),
  category: z.string().min(1, "Required"),
  amount: z.coerce.number().min(0),
  notes: z.string().optional(),
});
type ExpenseValues = z.input<typeof expenseSchema>;

export function GaragesPage() {
  const { hasRole } = useAuth();
  const canManage = hasRole("manager");
  const { data: garages = [], isLoading } = useList<Garage>("garages", { orderBy: "name", ascending: true });
  const { data: gExpenses = [] } = useList<GarageExpense>("garage_expenses", {
    select: "*, garage:garages(*)",
    orderBy: "entry_date",
  });
  const garageMut = useMutate("garages", "Garage");
  const expMut = useMutate("garage_expenses", "Garage Expense");

  const [garageOpen, setGarageOpen] = useState(false);
  const [editingGarage, setEditingGarage] = useState<Garage | null>(null);
  const [delGarage, setDelGarage] = useState<string | null>(null);

  const [expOpen, setExpOpen] = useState(false);
  const [editingExp, setEditingExp] = useState<GarageExpense | null>(null);
  const [delExp, setDelExp] = useState<string | null>(null);

  const gForm = useForm<GarageValues>({ resolver: zodResolver(garageSchema) });
  const eForm = useForm<ExpenseValues>({ resolver: zodResolver(expenseSchema) });

  useEffect(() => {
    if (garageOpen)
      gForm.reset(editingGarage ? ({ ...editingGarage } as unknown as GarageValues) : ({ monthly_rent: 0 } as unknown as GarageValues));
  }, [garageOpen, editingGarage, gForm]);

  useEffect(() => {
    if (expOpen)
      eForm.reset(
        editingExp
          ? ({ ...editingExp } as unknown as ExpenseValues)
          : ({ entry_date: todayISO(), category: "rent", amount: 0 } as unknown as ExpenseValues),
      );
  }, [expOpen, editingExp, eForm]);

  const totalMonthlyRent = garages.reduce((s, g) => s + Number(g.monthly_rent), 0);
  const totalExpenses = gExpenses.reduce((s, e) => s + Number(e.amount), 0);

  async function submitGarage(values: GarageValues) {
    if (editingGarage) await garageMut.update.mutateAsync({ id: editingGarage.id, values });
    else await garageMut.create.mutateAsync(values);
    setGarageOpen(false);
  }
  async function submitExpense(values: ExpenseValues) {
    if (editingExp) await expMut.update.mutateAsync({ id: editingExp.id, values });
    else await expMut.create.mutateAsync(values);
    setExpOpen(false);
  }

  const garageCols: Column<Garage>[] = [
    { key: "name", header: "Garage", sortValue: (r) => r.name, exportValue: (r) => r.name, cell: (r) => <span className="font-medium">{r.name}</span> },
    { key: "address", header: "Address", sortValue: (r) => r.address ?? "", cell: (r) => <span className="text-sm text-muted-foreground">{r.address ?? "—"}</span> },
    { key: "rent", header: "Monthly Rent", sortValue: (r) => Number(r.monthly_rent), exportValue: (r) => Number(r.monthly_rent), cell: (r) => formatCurrency(r.monthly_rent) },
  ];

  const expCols: Column<GarageExpense>[] = [
    { key: "date", header: "Date", sortValue: (r) => r.entry_date, exportValue: (r) => formatDate(r.entry_date), cell: (r) => formatDate(r.entry_date) },
    { key: "garage", header: "Garage", sortValue: (r) => r.garage?.name ?? "", exportValue: (r) => r.garage?.name ?? "", cell: (r) => r.garage?.name ?? "—" },
    { key: "category", header: "Category", sortValue: (r) => r.category, exportValue: (r) => labelOf(GARAGE_EXPENSE_CATEGORIES, r.category), cell: (r) => <Badge variant="secondary">{humanize(r.category)}</Badge> },
    { key: "amount", header: "Amount", sortValue: (r) => Number(r.amount), exportValue: (r) => Number(r.amount), cell: (r) => <span className="font-medium text-destructive">{formatCurrency(r.amount)}</span> },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Garage" description="Garages, allocations and garage expenses." />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard title="Total Garages" value={garages.length} icon={Warehouse} />
        <StatCard title="Total Monthly Rent" value={formatCurrency(totalMonthlyRent)} icon={Warehouse} accent="warning" />
        <StatCard title="Total Garage Expenses" value={formatCurrency(totalExpenses)} icon={Warehouse} accent="destructive" />
      </div>

      <Tabs defaultValue="garages">
        <TabsList>
          <TabsTrigger value="garages">Garages</TabsTrigger>
          <TabsTrigger value="expenses">Garage Expenses</TabsTrigger>
        </TabsList>

        <TabsContent value="garages">
          <div className="mb-4 flex justify-end">
            {canManage && <Button onClick={() => { setEditingGarage(null); setGarageOpen(true); }}><Plus className="h-4 w-4" /> Add Garage</Button>}
          </div>
          <DataTable
            data={garages}
            columns={garageCols}
            loading={isLoading}
            searchKeys={(r) => `${r.name} ${r.address ?? ""}`}
            exportFilename="garages"
            emptyMessage="No garages yet."
            actions={canManage ? (r) => <RowActions onEdit={() => { setEditingGarage(r); setGarageOpen(true); }} onDelete={() => setDelGarage(r.id)} /> : undefined}
          />
        </TabsContent>

        <TabsContent value="expenses">
          <div className="mb-4 flex justify-end">
            {canManage && <Button onClick={() => { setEditingExp(null); setExpOpen(true); }}><Plus className="h-4 w-4" /> Add Garage Expense</Button>}
          </div>
          <DataTable
            data={gExpenses}
            columns={expCols}
            searchKeys={(r) => `${r.garage?.name ?? ""} ${r.category}`}
            exportFilename="garage-expenses"
            emptyMessage="No garage expenses yet."
            actions={canManage ? (r) => <RowActions onEdit={() => { setEditingExp(r); setExpOpen(true); }} onDelete={() => setDelExp(r.id)} /> : undefined}
          />
        </TabsContent>
      </Tabs>

      {/* Garage dialog */}
      <Dialog open={garageOpen} onOpenChange={setGarageOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editingGarage ? "Edit Garage" : "Add Garage"}</DialogTitle></DialogHeader>
          <form onSubmit={gForm.handleSubmit(submitGarage)} className="space-y-4">
            <Field label="Garage Name" required error={gForm.formState.errors.name?.message}>
              <Input {...gForm.register("name")} />
            </Field>
            <Field label="Address"><Textarea {...gForm.register("address")} rows={2} /></Field>
            <Field label="Monthly Rent" required error={gForm.formState.errors.monthly_rent?.message}>
              <Input type="number" step="0.01" {...gForm.register("monthly_rent")} />
            </Field>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setGarageOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={garageMut.create.isPending || garageMut.update.isPending}>{editingGarage ? "Save" : "Add"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Garage expense dialog */}
      <Dialog open={expOpen} onOpenChange={setExpOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editingExp ? "Edit Garage Expense" : "Add Garage Expense"}</DialogTitle></DialogHeader>
          <form onSubmit={eForm.handleSubmit(submitExpense)} className="space-y-4">
            <Field label="Garage" required error={eForm.formState.errors.garage_id?.message}>
              <Select value={eForm.watch("garage_id")} onValueChange={(v) => eForm.setValue("garage_id", v)}>
                <SelectTrigger><SelectValue placeholder="Select garage" /></SelectTrigger>
                <SelectContent>{garages.map((g) => <SelectItem key={g.id} value={g.id}>{g.name}</SelectItem>)}</SelectContent>
              </Select>
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Date" required>
                <Input type="date" {...eForm.register("entry_date")} />
              </Field>
              <Field label="Amount" required error={eForm.formState.errors.amount?.message}>
                <Input type="number" step="0.01" {...eForm.register("amount")} />
              </Field>
              <Field label="Category" required>
                <Select value={eForm.watch("category")} onValueChange={(v) => eForm.setValue("category", v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{GARAGE_EXPENSE_CATEGORIES.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent>
                </Select>
              </Field>
            </div>
            <Field label="Notes"><Textarea {...eForm.register("notes")} rows={2} /></Field>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setExpOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={expMut.create.isPending || expMut.update.isPending}>{editingExp ? "Save" : "Add"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog open={!!delGarage} onOpenChange={(o) => !o && setDelGarage(null)} title="Delete garage?" loading={garageMut.remove.isPending}
        onConfirm={async () => { if (delGarage) await garageMut.remove.mutateAsync(delGarage); setDelGarage(null); }} />
      <ConfirmDialog open={!!delExp} onOpenChange={(o) => !o && setDelExp(null)} title="Delete garage expense?" loading={expMut.remove.isPending}
        onConfirm={async () => { if (delExp) await expMut.remove.mutateAsync(delExp); setDelExp(null); }} />
    </div>
  );
}
