import { useMemo } from "react";
import {
  startOfMonth,
  endOfMonth,
  subMonths,
  format,
  parseISO,
  isWithinInterval,
} from "date-fns";
import { useList } from "./useCrud";
import { daysUntil } from "@/lib/utils";
import type {
  Vehicle,
  Rental,
  RentCollection,
  Income,
  Expense,
  Driver,
  Loan,
  LoanInstallment,
} from "@/types/db";

export interface AlertItem {
  id: string;
  kind: string;
  label: string;
  days: number;
}

export function useDashboard() {
  const vehicles = useList<Vehicle>("vehicles");
  const drivers = useList<Driver>("drivers");
  const rentals = useList<Rental>("rentals", {
    select: "*, vehicle:vehicles(*), driver:drivers(*)",
  });
  const collections = useList<RentCollection>("rent_collections");
  const income = useList<Income>("income");
  const expenses = useList<Expense>("expenses");
  const loans = useList<Loan>("loans");
  const installments = useList<LoanInstallment>("loan_installments");

  const loading =
    vehicles.isLoading ||
    rentals.isLoading ||
    collections.isLoading ||
    income.isLoading ||
    expenses.isLoading;

  const data = useMemo(() => {
    const v = vehicles.data ?? [];
    const r = rentals.data ?? [];
    const c = collections.data ?? [];
    const inc = income.data ?? [];
    const exp = expenses.data ?? [];
    const d = drivers.data ?? [];
    const l = loans.data ?? [];
    const inst = installments.data ?? [];

    const now = new Date();
    const today = format(now, "yyyy-MM-dd");
    const monthStart = startOfMonth(now);
    const monthEnd = endOfMonth(now);
    const inThisMonth = (iso: string) =>
      isWithinInterval(parseISO(iso), { start: monthStart, end: monthEnd });

    // Stat cards
    const totalVehicles = v.length;
    const activeVehicles = v.filter((x) => x.status === "active" || x.status === "on_rent").length;
    const maintenanceVehicles = v.filter((x) => x.status === "maintenance").length;
    const garageVehicles = v.filter((x) => x.status === "garage").length;
    const activeRentals = r.filter((x) => x.status === "active");

    const todayCollection = c
      .filter((x) => x.collection_date === today)
      .reduce((s, x) => s + Number(x.amount), 0);

    const monthlyCollection = c
      .filter((x) => inThisMonth(x.collection_date))
      .reduce((s, x) => s + Number(x.amount), 0);

    const monthlyIncome = inc
      .filter((x) => inThisMonth(x.entry_date))
      .reduce((s, x) => s + Number(x.amount), 0);

    const monthlyExpense = exp
      .filter((x) => inThisMonth(x.entry_date))
      .reduce((s, x) => s + Number(x.amount), 0);

    const netProfit = monthlyIncome - monthlyExpense;

    // Today's due = (sum daily rent of active rentals) - today's collection
    const expectedToday = activeRentals.reduce((s, x) => s + Number(x.daily_rent), 0);
    const todayDue = Math.max(0, expectedToday - todayCollection);

    // ----- Charts -----
    // Income vs Expense, last 12 months
    const monthly = Array.from({ length: 12 }).map((_, i) => {
      const m = subMonths(now, 11 - i);
      const ms = startOfMonth(m);
      const me = endOfMonth(m);
      const within = (iso: string) => isWithinInterval(parseISO(iso), { start: ms, end: me });
      return {
        month: format(m, "MMM"),
        income: inc.filter((x) => within(x.entry_date)).reduce((s, x) => s + Number(x.amount), 0),
        expense: exp.filter((x) => within(x.entry_date)).reduce((s, x) => s + Number(x.amount), 0),
      };
    });

    // Vehicle-wise profit (income - expense per vehicle)
    const vehicleProfit = v
      .map((veh) => {
        const vIncome = inc
          .filter((x) => x.vehicle_id === veh.id)
          .reduce((s, x) => s + Number(x.amount), 0);
        const vColl = c
          .filter((x) => r.find((rr) => rr.id === x.rental_id)?.vehicle_id === veh.id)
          .reduce((s, x) => s + Number(x.amount), 0);
        const vExpense = exp
          .filter((x) => x.vehicle_id === veh.id)
          .reduce((s, x) => s + Number(x.amount), 0);
        return {
          name: veh.vehicle_code,
          profit: vIncome + vColl - vExpense,
        };
      })
      .sort((a, b) => b.profit - a.profit)
      .slice(0, 6);

    // Collection trend, last 14 days
    const collectionTrend = Array.from({ length: 14 }).map((_, i) => {
      const day = subMonths(now, 0);
      day.setDate(now.getDate() - (13 - i));
      const iso = format(day, "yyyy-MM-dd");
      return {
        day: format(day, "dd MMM"),
        amount: c
          .filter((x) => x.collection_date === iso)
          .reduce((s, x) => s + Number(x.amount), 0),
      };
    });

    // Expense distribution by category (this month)
    const expenseByCat = new Map<string, number>();
    exp
      .filter((x) => inThisMonth(x.entry_date))
      .forEach((x) => {
        expenseByCat.set(x.category, (expenseByCat.get(x.category) ?? 0) + Number(x.amount));
      });
    const expenseDistribution = Array.from(expenseByCat.entries()).map(([name, value]) => ({
      name,
      value,
    }));

    // ----- Alerts -----
    const alerts: AlertItem[] = [];
    const pushExpiry = (id: string, kind: string, label: string, date: string | null) => {
      const days = daysUntil(date);
      if (days !== null && days <= 30) alerts.push({ id: `${kind}-${id}`, kind, label, days });
    };
    v.forEach((veh) => {
      pushExpiry(veh.id, "Tax Token", `${veh.vehicle_code} tax token`, veh.tax_token_expiry);
      pushExpiry(veh.id, "Fitness", `${veh.vehicle_code} fitness`, veh.fitness_expiry);
      pushExpiry(veh.id, "Insurance", `${veh.vehicle_code} insurance`, veh.insurance_expiry);
      pushExpiry(veh.id, "Route Permit", `${veh.vehicle_code} route permit`, veh.route_permit_expiry);
    });
    d.forEach((dr) => {
      pushExpiry(dr.id, "License", `${dr.name}'s license`, dr.license_expiry);
    });
    // Loan installment due (next due based on end date proximity)
    l.forEach((loan) => {
      const paid = inst
        .filter((x) => x.loan_id === loan.id)
        .reduce((s, x) => s + Number(x.amount), 0);
      if (paid < Number(loan.total_amount)) {
        pushExpiry(loan.id, "Loan", `${loan.lender_name} installment`, loan.end_date);
      }
    });
    alerts.sort((a, b) => a.days - b.days);

    return {
      stats: {
        totalVehicles,
        activeVehicles,
        maintenanceVehicles,
        garageVehicles,
        activeRentals: activeRentals.length,
        todayCollection,
        todayDue,
        monthlyIncome,
        monthlyExpense,
        netProfit,
        monthlyCollection,
      },
      monthly,
      vehicleProfit,
      collectionTrend,
      expenseDistribution,
      alerts,
    };
  }, [
    vehicles.data,
    rentals.data,
    collections.data,
    income.data,
    expenses.data,
    drivers.data,
    loans.data,
    installments.data,
  ]);

  return { ...data, loading };
}
