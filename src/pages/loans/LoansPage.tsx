import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useEffect, useMemo, useState } from "react";
import { Plus, Landmark, CreditCard, Wallet } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatCard } from "@/components/shared/StatCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
import { EmptyState } from "@/components/shared/EmptyState";
import { Badge } from "@/components/ui/badge";
import { useList, useMutate } from "@/hooks/useCrud";
import { useAuth } from "@/contexts/AuthContext";
import { formatCurrency, formatDate, todayISO } from "@/lib/utils";
import type { Loan, LoanInstallment, Vehicle } from "@/types/db";

const loanSchema = z.object({
  vehicle_id: z.string().optional(),
  lender_name: z.string().min(1, "Required"),
  total_amount: z.coerce.number().min(0),
  installment_amount: z.coerce.number().min(0),
  start_date: z.string().optional(),
  end_date: z.string().optional(),
});
type LoanValues = z.input<typeof loanSchema>;

const instSchema = z.object({
  payment_date: z.string().min(1, "Required"),
  amount: z.coerce.number().min(0),
  notes: z.string().optional(),
});
type InstValues = z.input<typeof instSchema>;

export function LoansPage() {
  const { hasRole } = useAuth();
  const canManage = hasRole("accountant");
  const { data: loans = [], isLoading } = useList<Loan>("loans", { select: "*, vehicle:vehicles(*)" });
  const { data: installments = [] } = useList<LoanInstallment>("loan_installments");
  const { data: vehicles = [] } = useList<Vehicle>("vehicles");
  const loanMut = useMutate("loans", "Loan");
  const instMut = useMutate("loan_installments", "Installment");

  const [loanOpen, setLoanOpen] = useState(false);
  const [editingLoan, setEditingLoan] = useState<Loan | null>(null);
  const [delLoan, setDelLoan] = useState<string | null>(null);
  const [detailLoan, setDetailLoan] = useState<Loan | null>(null);

  const lForm = useForm<LoanValues>({ resolver: zodResolver(loanSchema) });
  const iForm = useForm<InstValues>({ resolver: zodResolver(instSchema) });

  useEffect(() => {
    if (loanOpen)
      lForm.reset(
        editingLoan
          ? ({ ...editingLoan } as unknown as LoanValues)
          : ({ total_amount: 0, installment_amount: 0 } as unknown as LoanValues),
      );
  }, [loanOpen, editingLoan, lForm]);

  useEffect(() => {
    if (detailLoan) iForm.reset({ payment_date: todayISO(), amount: detailLoan.installment_amount } as unknown as InstValues);
  }, [detailLoan, iForm]);

  const paidByLoan = useMemo(() => {
    const m = new Map<string, number>();
    installments.forEach((i) => m.set(i.loan_id, (m.get(i.loan_id) ?? 0) + Number(i.amount)));
    return m;
  }, [installments]);

  const totalLoan = loans.reduce((s, l) => s + Number(l.total_amount), 0);
  const totalPaid = installments.reduce((s, i) => s + Number(i.amount), 0);
  const remaining = Math.max(0, totalLoan - totalPaid);

  async function submitLoan(values: LoanValues) {
    const payload = {
      ...values,
      vehicle_id: values.vehicle_id || null,
      start_date: values.start_date || null,
      end_date: values.end_date || null,
    };
    if (editingLoan) await loanMut.update.mutateAsync({ id: editingLoan.id, values: payload });
    else await loanMut.create.mutateAsync(payload);
    setLoanOpen(false);
  }

  async function submitInstallment(values: InstValues) {
    if (!detailLoan) return;
    await instMut.create.mutateAsync({ ...values, loan_id: detailLoan.id });
    iForm.reset({ payment_date: todayISO(), amount: detailLoan.installment_amount } as unknown as InstValues);
  }

  const columns: Column<Loan>[] = [
    { key: "lender", header: "Lender", sortValue: (r) => r.lender_name, exportValue: (r) => r.lender_name, cell: (r) => <span className="font-medium">{r.lender_name}</span> },
    { key: "vehicle", header: "Vehicle", sortValue: (r) => r.vehicle?.vehicle_code ?? "", cell: (r) => r.vehicle?.vehicle_code ?? "—" },
    { key: "total", header: "Total", sortValue: (r) => Number(r.total_amount), exportValue: (r) => Number(r.total_amount), cell: (r) => formatCurrency(r.total_amount) },
    {
      key: "paid",
      header: "Paid",
      exportValue: (r) => paidByLoan.get(r.id) ?? 0,
      cell: (r) => <span className="text-success">{formatCurrency(paidByLoan.get(r.id) ?? 0)}</span>,
    },
    {
      key: "due",
      header: "Remaining",
      exportValue: (r) => Math.max(0, Number(r.total_amount) - (paidByLoan.get(r.id) ?? 0)),
      cell: (r) => {
        const due = Math.max(0, Number(r.total_amount) - (paidByLoan.get(r.id) ?? 0));
        return <span className={due === 0 ? "text-success" : "text-destructive font-medium"}>{due === 0 ? "Cleared" : formatCurrency(due)}</span>;
      },
    },
    { key: "end", header: "End Date", sortValue: (r) => r.end_date ?? "", exportValue: (r) => formatDate(r.end_date), cell: (r) => formatDate(r.end_date) },
  ];

  const detailInstallments = installments
    .filter((i) => i.loan_id === detailLoan?.id)
    .sort((a, b) => (a.payment_date < b.payment_date ? 1 : -1));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Loans"
        description="Vehicle financing and installment tracking."
        actions={canManage && <Button onClick={() => { setEditingLoan(null); setLoanOpen(true); }}><Plus className="h-4 w-4" /> Add Loan</Button>}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard title="Total Loan" value={formatCurrency(totalLoan)} icon={Landmark} />
        <StatCard title="Paid Amount" value={formatCurrency(totalPaid)} icon={CreditCard} accent="success" />
        <StatCard title="Remaining Due" value={formatCurrency(remaining)} icon={Wallet} accent="destructive" />
      </div>

      <DataTable
        data={loans}
        columns={columns}
        loading={isLoading}
        searchKeys={(r) => `${r.lender_name} ${r.vehicle?.vehicle_code ?? ""}`}
        exportFilename="loans"
        emptyMessage="No loans recorded yet."
        actions={(r) => (
          <div className="flex items-center justify-end gap-1">
            <Button variant="ghost" size="sm" onClick={() => setDetailLoan(r)}>Installments</Button>
            {canManage && (
              <RowActions onEdit={() => { setEditingLoan(r); setLoanOpen(true); }} onDelete={() => setDelLoan(r.id)} />
            )}
          </div>
        )}
      />

      {/* Loan form */}
      <Dialog open={loanOpen} onOpenChange={setLoanOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editingLoan ? "Edit Loan" : "Add Loan"}</DialogTitle></DialogHeader>
          <form onSubmit={lForm.handleSubmit(submitLoan)} className="space-y-4">
            <Field label="Lender Name" required error={lForm.formState.errors.lender_name?.message}>
              <Input {...lForm.register("lender_name")} />
            </Field>
            <Field label="Vehicle (optional)">
              <Select value={lForm.watch("vehicle_id") ?? ""} onValueChange={(v) => lForm.setValue("vehicle_id", v)}>
                <SelectTrigger><SelectValue placeholder="None" /></SelectTrigger>
                <SelectContent>{vehicles.map((v) => <SelectItem key={v.id} value={v.id}>{v.vehicle_code}</SelectItem>)}</SelectContent>
              </Select>
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Total Loan Amount" required error={lForm.formState.errors.total_amount?.message}>
                <Input type="number" step="0.01" {...lForm.register("total_amount")} />
              </Field>
              <Field label="Installment Amount" required error={lForm.formState.errors.installment_amount?.message}>
                <Input type="number" step="0.01" {...lForm.register("installment_amount")} />
              </Field>
              <Field label="Start Date"><Input type="date" {...lForm.register("start_date")} /></Field>
              <Field label="End Date"><Input type="date" {...lForm.register("end_date")} /></Field>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setLoanOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={loanMut.create.isPending || loanMut.update.isPending}>{editingLoan ? "Save" : "Add"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Installments detail */}
      <Dialog open={!!detailLoan} onOpenChange={(o) => !o && setDetailLoan(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{detailLoan?.lender_name} — Installments</DialogTitle>
            <DialogDescription>
              {formatCurrency(paidByLoan.get(detailLoan?.id ?? "") ?? 0)} paid of {formatCurrency(detailLoan?.total_amount)}
            </DialogDescription>
          </DialogHeader>

          {canManage && (
            <form onSubmit={iForm.handleSubmit(submitInstallment)} className="flex items-end gap-2">
              <Field label="Date" className="flex-1"><Input type="date" {...iForm.register("payment_date")} /></Field>
              <Field label="Amount" className="flex-1"><Input type="number" step="0.01" {...iForm.register("amount")} /></Field>
              <Button type="submit" disabled={instMut.create.isPending}><Plus className="h-4 w-4" /></Button>
            </form>
          )}

          <div className="max-h-72 space-y-2 overflow-y-auto">
            {detailInstallments.length === 0 ? (
              <EmptyState message="No installments paid yet." />
            ) : (
              detailInstallments.map((i) => (
                <div key={i.id} className="flex items-center justify-between rounded-lg border px-3 py-2">
                  <div>
                    <p className="text-sm font-medium">{formatCurrency(i.amount)}</p>
                    <p className="text-xs text-muted-foreground">{formatDate(i.payment_date)}</p>
                  </div>
                  {canManage && (
                    <Button variant="ghost" size="sm" onClick={() => instMut.remove.mutate(i.id)}>Remove</Button>
                  )}
                </div>
              ))
            )}
          </div>
          <Badge variant="secondary" className="w-fit">
            {detailInstallments.length} installment(s)
          </Badge>
        </DialogContent>
      </Dialog>

      <ConfirmDialog open={!!delLoan} onOpenChange={(o) => !o && setDelLoan(null)} title="Delete loan?" description="This also removes its installments." loading={loanMut.remove.isPending}
        onConfirm={async () => { if (delLoan) await loanMut.remove.mutateAsync(delLoan); setDelLoan(null); }} />
    </div>
  );
}
