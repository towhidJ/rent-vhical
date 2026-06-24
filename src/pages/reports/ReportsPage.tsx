import { useMemo, useState } from "react";
import { parseISO, isWithinInterval, format } from "date-fns";
import { TrendingUp, TrendingDown, PiggyBank } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatCard } from "@/components/shared/StatCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DataTable, type Column } from "@/components/shared/DataTable";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Field } from "@/components/shared/Field";
import { useList } from "@/hooks/useCrud";
import { formatCurrency, formatDate, humanize } from "@/lib/utils";
import { labelOf, EXPENSE_CATEGORIES } from "@/lib/constants";
import type {
  Driver,
  Expense,
  Income,
  Rental,
  RentCollection,
  Vehicle,
} from "@/types/db";

interface VehicleProfitRow {
  id: string;
  code: string;
  name: string;
  income: number;
  expense: number;
  profit: number;
}

export function ReportsPage() {
  const { data: vehicles = [] } = useList<Vehicle>("vehicles");
  const { data: drivers = [] } = useList<Driver>("drivers");
  const { data: rentals = [] } = useList<Rental>("rentals", { select: "*, vehicle:vehicles(*), driver:drivers(*)" });
  const { data: collections = [] } = useList<RentCollection>("rent_collections", { select: "*, rental:rentals(*, vehicle:vehicles(*), driver:drivers(*))", orderBy: "collection_date" });
  const { data: income = [] } = useList<Income>("income", { orderBy: "entry_date" });
  const { data: expenses = [] } = useList<Expense>("expenses", { select: "*, vehicle:vehicles(*)", orderBy: "entry_date" });

  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [vehicleFilter, setVehicleFilter] = useState("");
  const [driverFilter, setDriverFilter] = useState("");

  const inRange = useMemo(() => {
    return (iso: string) => {
      if (!from && !to) return true;
      const d = parseISO(iso);
      const start = from ? parseISO(from) : new Date("1900-01-01");
      const end = to ? parseISO(to) : new Date("2999-12-31");
      return isWithinInterval(d, { start, end });
    };
  }, [from, to]);

  // ----- P&L -----
  const collInRange = collections.filter((c) => inRange(c.collection_date));
  const incInRange = income.filter((i) => inRange(i.entry_date));
  const expInRange = expenses.filter((e) => inRange(e.entry_date));
  const totalIncome = incInRange.reduce((s, i) => s + Number(i.amount), 0);
  const totalCollections = collInRange.reduce((s, c) => s + Number(c.amount), 0);
  const grossIncome = totalIncome + totalCollections;
  const totalExpense = expInRange.reduce((s, e) => s + Number(e.amount), 0);
  const netProfit = grossIncome - totalExpense;

  // ----- Vehicle profit -----
  const vehicleProfit: VehicleProfitRow[] = vehicles.map((v) => {
    const vIncome =
      incInRange.filter((i) => i.vehicle_id === v.id).reduce((s, i) => s + Number(i.amount), 0) +
      collInRange.filter((c) => c.rental?.vehicle_id === v.id).reduce((s, c) => s + Number(c.amount), 0);
    const vExpense = expInRange.filter((e) => e.vehicle_id === v.id).reduce((s, e) => s + Number(e.amount), 0);
    return { id: v.id, code: v.vehicle_code, name: v.name, income: vIncome, expense: vExpense, profit: vIncome - vExpense };
  });

  // ----- Daily collections (filtered) -----
  const filteredCollections = collInRange.filter((c) => {
    if (vehicleFilter && c.rental?.vehicle_id !== vehicleFilter) return false;
    if (driverFilter && c.rental?.driver_id !== driverFilter) return false;
    return true;
  });

  // ----- Monthly income / expense -----
  const monthlyMap = useMemo(() => {
    const map = new Map<string, { income: number; expense: number }>();
    incInRange.forEach((i) => {
      const k = format(parseISO(i.entry_date), "yyyy-MM");
      const cur = map.get(k) ?? { income: 0, expense: 0 };
      cur.income += Number(i.amount);
      map.set(k, cur);
    });
    collInRange.forEach((c) => {
      const k = format(parseISO(c.collection_date), "yyyy-MM");
      const cur = map.get(k) ?? { income: 0, expense: 0 };
      cur.income += Number(c.amount);
      map.set(k, cur);
    });
    expInRange.forEach((e) => {
      const k = format(parseISO(e.entry_date), "yyyy-MM");
      const cur = map.get(k) ?? { income: 0, expense: 0 };
      cur.expense += Number(e.amount);
      map.set(k, cur);
    });
    return Array.from(map.entries())
      .map(([month, v]) => ({ id: month, month, ...v, net: v.income - v.expense }))
      .sort((a, b) => (a.month < b.month ? 1 : -1));
  }, [incInRange, collInRange, expInRange]);

  const vpCols: Column<VehicleProfitRow>[] = [
    { key: "code", header: "Vehicle", sortValue: (r) => r.code, exportValue: (r) => `${r.code} ${r.name}`, cell: (r) => <div><p className="font-medium">{r.code}</p><p className="text-xs text-muted-foreground">{r.name}</p></div> },
    { key: "income", header: "Income", sortValue: (r) => r.income, exportValue: (r) => r.income, cell: (r) => <span className="text-success">{formatCurrency(r.income)}</span> },
    { key: "expense", header: "Expense", sortValue: (r) => r.expense, exportValue: (r) => r.expense, cell: (r) => <span className="text-destructive">{formatCurrency(r.expense)}</span> },
    { key: "profit", header: "Profit", sortValue: (r) => r.profit, exportValue: (r) => r.profit, cell: (r) => <span className={r.profit >= 0 ? "font-medium text-success" : "font-medium text-destructive"}>{formatCurrency(r.profit)}</span> },
  ];

  const collCols: Column<RentCollection>[] = [
    { key: "date", header: "Date", sortValue: (r) => r.collection_date, exportValue: (r) => formatDate(r.collection_date), cell: (r) => formatDate(r.collection_date) },
    { key: "vehicle", header: "Vehicle", sortValue: (r) => r.rental?.vehicle?.vehicle_code ?? "", exportValue: (r) => r.rental?.vehicle?.vehicle_code ?? "", cell: (r) => r.rental?.vehicle?.vehicle_code ?? "—" },
    { key: "driver", header: "Driver", sortValue: (r) => r.rental?.driver?.name ?? "", exportValue: (r) => r.rental?.driver?.name ?? "", cell: (r) => r.rental?.driver?.name ?? "—" },
    { key: "method", header: "Method", exportValue: (r) => humanize(r.payment_method), cell: (r) => humanize(r.payment_method) },
    { key: "amount", header: "Amount", sortValue: (r) => Number(r.amount), exportValue: (r) => Number(r.amount), cell: (r) => <span className="font-medium text-success">{formatCurrency(r.amount)}</span> },
  ];

  const monthCols: Column<{ id: string; month: string; income: number; expense: number; net: number }>[] = [
    { key: "month", header: "Month", sortValue: (r) => r.month, exportValue: (r) => r.month, cell: (r) => format(parseISO(r.month + "-01"), "MMMM yyyy") },
    { key: "income", header: "Income", sortValue: (r) => r.income, exportValue: (r) => r.income, cell: (r) => <span className="text-success">{formatCurrency(r.income)}</span> },
    { key: "expense", header: "Expense", sortValue: (r) => r.expense, exportValue: (r) => r.expense, cell: (r) => <span className="text-destructive">{formatCurrency(r.expense)}</span> },
    { key: "net", header: "Net", sortValue: (r) => r.net, exportValue: (r) => r.net, cell: (r) => <span className={r.net >= 0 ? "font-medium text-success" : "font-medium text-destructive"}>{formatCurrency(r.net)}</span> },
  ];

  // Expense by category
  const expenseByCat = useMemo(() => {
    const m = new Map<string, number>();
    expInRange.forEach((e) => m.set(e.category, (m.get(e.category) ?? 0) + Number(e.amount)));
    return Array.from(m.entries()).map(([id, amount]) => ({ id, category: id, amount }));
  }, [expInRange]);

  const catCols: Column<{ id: string; category: string; amount: number }>[] = [
    { key: "category", header: "Category", sortValue: (r) => r.category, exportValue: (r) => labelOf(EXPENSE_CATEGORIES, r.category), cell: (r) => labelOf(EXPENSE_CATEGORIES, r.category) },
    { key: "amount", header: "Amount", sortValue: (r) => r.amount, exportValue: (r) => r.amount, cell: (r) => <span className="font-medium text-destructive">{formatCurrency(r.amount)}</span> },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Reports" description="Profit, collections, income/expense and ledgers." />

      {/* Date range filter */}
      <Card>
        <CardContent className="flex flex-wrap items-end gap-4 pt-5">
          <Field label="From" className="w-40"><Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></Field>
          <Field label="To" className="w-40"><Input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></Field>
          <p className="pb-2 text-sm text-muted-foreground">
            {from || to ? `Filtered ${from || "…"} → ${to || "…"}` : "Showing all time"}
          </p>
        </CardContent>
      </Card>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard title="Total Income" value={formatCurrency(grossIncome)} icon={TrendingUp} accent="success" />
        <StatCard title="Total Expense" value={formatCurrency(totalExpense)} icon={TrendingDown} accent="destructive" />
        <StatCard title="Net Profit" value={formatCurrency(netProfit)} icon={PiggyBank} accent={netProfit >= 0 ? "success" : "destructive"} />
      </div>

      <Tabs defaultValue="vehicle">
        <TabsList className="flex-wrap">
          <TabsTrigger value="vehicle">Vehicle Profit</TabsTrigger>
          <TabsTrigger value="collections">Daily Collections</TabsTrigger>
          <TabsTrigger value="monthly">Monthly I/E</TabsTrigger>
          <TabsTrigger value="expense">Expense by Category</TabsTrigger>
        </TabsList>

        <TabsContent value="vehicle">
          <DataTable data={vehicleProfit} columns={vpCols} searchKeys={(r) => `${r.code} ${r.name}`} exportFilename="vehicle-profit-report" emptyMessage="No data." />
        </TabsContent>

        <TabsContent value="collections">
          <div className="mb-4 flex flex-wrap gap-4">
            <Field label="Vehicle" className="w-48">
              <Select value={vehicleFilter} onValueChange={setVehicleFilter}>
                <SelectTrigger><SelectValue placeholder="All vehicles" /></SelectTrigger>
                <SelectContent>{vehicles.map((v) => <SelectItem key={v.id} value={v.id}>{v.vehicle_code}</SelectItem>)}</SelectContent>
              </Select>
            </Field>
            <Field label="Driver" className="w-48">
              <Select value={driverFilter} onValueChange={setDriverFilter}>
                <SelectTrigger><SelectValue placeholder="All drivers" /></SelectTrigger>
                <SelectContent>{drivers.map((d) => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}</SelectContent>
              </Select>
            </Field>
            {(vehicleFilter || driverFilter) && (
              <button className="self-end pb-2 text-sm text-primary" onClick={() => { setVehicleFilter(""); setDriverFilter(""); }}>
                Clear filters
              </button>
            )}
          </div>
          <DataTable data={filteredCollections} columns={collCols} searchKeys={(r) => `${r.rental?.vehicle?.vehicle_code ?? ""} ${r.rental?.driver?.name ?? ""}`} exportFilename="daily-collection-report" emptyMessage="No collections in range." />
        </TabsContent>

        <TabsContent value="monthly">
          <DataTable data={monthlyMap} columns={monthCols} exportFilename="monthly-income-expense" emptyMessage="No data in range." />
        </TabsContent>

        <TabsContent value="expense">
          <DataTable data={expenseByCat} columns={catCols} exportFilename="expense-by-category" emptyMessage="No expenses in range." />
        </TabsContent>
      </Tabs>

      <Card>
        <CardHeader><CardTitle>Profit &amp; Loss Summary</CardTitle></CardHeader>
        <CardContent className="space-y-2 text-sm">
          <Row label="Rent Collections" value={formatCurrency(totalCollections)} />
          <Row label="Other Income" value={formatCurrency(totalIncome)} />
          <Row label="Gross Income" value={formatCurrency(grossIncome)} bold />
          <Row label="Total Expense" value={`- ${formatCurrency(totalExpense)}`} negative />
          <div className="border-t pt-2">
            <Row label="Net Profit" value={formatCurrency(netProfit)} bold positive={netProfit >= 0} negative={netProfit < 0} />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function Row({ label, value, bold, positive, negative }: { label: string; value: string; bold?: boolean; positive?: boolean; negative?: boolean }) {
  return (
    <div className="flex items-center justify-between">
      <span className={bold ? "font-semibold" : "text-muted-foreground"}>{label}</span>
      <span className={`${bold ? "font-semibold" : ""} ${positive ? "text-success" : ""} ${negative ? "text-destructive" : ""}`}>{value}</span>
    </div>
  );
}
