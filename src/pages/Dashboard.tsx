import {
  Car,
  CheckCircle2,
  Wrench,
  Warehouse,
  ClipboardList,
  Wallet,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  PiggyBank,
  Bell,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatCard } from "@/components/shared/StatCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/shared/EmptyState";
import { useDashboard } from "@/hooks/useDashboard";
import { useAuth } from "@/contexts/AuthContext";
import { formatCurrency, humanize } from "@/lib/utils";

const PIE_COLORS = [
  "#2563eb",
  "#16a34a",
  "#f59e0b",
  "#ef4444",
  "#8b5cf6",
  "#06b6d4",
  "#ec4899",
  "#64748b",
];

export function Dashboard() {
  const { profile } = useAuth();
  const { stats, monthly, vehicleProfit, collectionTrend, expenseDistribution, alerts, loading } =
    useDashboard();

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome back${profile?.full_name ? `, ${profile.full_name.split(" ")[0]}` : ""} 👋`}
        description="Here's the health of your fleet business today."
      />

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        {loading ? (
          Array.from({ length: 10 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-xl" />)
        ) : (
          <>
            <StatCard title="Total Vehicles" value={stats.totalVehicles} icon={Car} />
            <StatCard title="Active Vehicles" value={stats.activeVehicles} icon={CheckCircle2} accent="success" />
            <StatCard title="In Maintenance" value={stats.maintenanceVehicles} icon={Wrench} accent="warning" />
            <StatCard title="In Garage" value={stats.garageVehicles} icon={Warehouse} />
            <StatCard title="Active Rentals" value={stats.activeRentals} icon={ClipboardList} />
            <StatCard title="Today's Collection" value={formatCurrency(stats.todayCollection)} icon={Wallet} accent="success" />
            <StatCard title="Today's Due" value={formatCurrency(stats.todayDue)} icon={AlertTriangle} accent="destructive" />
            <StatCard title="Monthly Income" value={formatCurrency(stats.monthlyIncome)} icon={TrendingUp} accent="success" />
            <StatCard title="Monthly Expense" value={formatCurrency(stats.monthlyExpense)} icon={TrendingDown} accent="warning" />
            <StatCard
              title="Net Profit"
              value={formatCurrency(stats.netProfit)}
              icon={PiggyBank}
              accent={stats.netProfit >= 0 ? "success" : "destructive"}
            />
          </>
        )}
      </div>

      {/* Charts row 1 */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Income vs Expense</CardTitle>
            <p className="text-sm text-muted-foreground">Last 12 months</p>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={monthly}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                <XAxis dataKey="month" fontSize={12} stroke="hsl(var(--muted-foreground))" />
                <YAxis fontSize={12} stroke="hsl(var(--muted-foreground))" />
                <Tooltip
                  formatter={(v: number) => formatCurrency(v)}
                  contentStyle={{
                    background: "hsl(var(--popover))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: 8,
                  }}
                />
                <Legend />
                <Bar dataKey="income" fill="#16a34a" radius={[4, 4, 0, 0]} name="Income" />
                <Bar dataKey="expense" fill="#ef4444" radius={[4, 4, 0, 0]} name="Expense" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Vehicle-wise Profit</CardTitle>
            <p className="text-sm text-muted-foreground">Top earners</p>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={vehicleProfit} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                <XAxis type="number" fontSize={12} stroke="hsl(var(--muted-foreground))" />
                <YAxis type="category" dataKey="name" fontSize={12} width={60} stroke="hsl(var(--muted-foreground))" />
                <Tooltip
                  formatter={(v: number) => formatCurrency(v)}
                  contentStyle={{
                    background: "hsl(var(--popover))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: 8,
                  }}
                />
                <Bar dataKey="profit" fill="#2563eb" radius={[0, 4, 4, 0]} name="Profit" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Charts row 2 */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Collection Trend</CardTitle>
            <p className="text-sm text-muted-foreground">Daily collection · last 14 days</p>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={260}>
              <AreaChart data={collectionTrend}>
                <defs>
                  <linearGradient id="collGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                <XAxis dataKey="day" fontSize={11} stroke="hsl(var(--muted-foreground))" />
                <YAxis fontSize={12} stroke="hsl(var(--muted-foreground))" />
                <Tooltip
                  formatter={(v: number) => formatCurrency(v)}
                  contentStyle={{
                    background: "hsl(var(--popover))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: 8,
                  }}
                />
                <Area type="monotone" dataKey="amount" stroke="#2563eb" fill="url(#collGrad)" name="Collection" />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Expense Distribution</CardTitle>
            <p className="text-sm text-muted-foreground">This month</p>
          </CardHeader>
          <CardContent>
            {expenseDistribution.length === 0 ? (
              <EmptyState message="No expenses this month" />
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie
                    data={expenseDistribution}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={90}
                    innerRadius={50}
                    paddingAngle={2}
                  >
                    {expenseDistribution.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(v: number, n: string) => [formatCurrency(v), humanize(n)]}
                    contentStyle={{
                      background: "hsl(var(--popover))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: 8,
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Alerts */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="h-4 w-4" /> Alerts & Reminders
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Document expiries and dues within the next 30 days
          </p>
        </CardHeader>
        <CardContent>
          {loading ? (
            <Skeleton className="h-24" />
          ) : alerts.length === 0 ? (
            <EmptyState message="All clear — no upcoming expiries or dues 🎉" />
          ) : (
            <div className="grid gap-2 sm:grid-cols-2">
              {alerts.slice(0, 12).map((a) => (
                <div
                  key={a.id}
                  className="flex items-center justify-between rounded-lg border bg-muted/30 px-3 py-2"
                >
                  <div className="flex items-center gap-2">
                    <AlertTriangle
                      className={
                        a.days < 0
                          ? "h-4 w-4 text-destructive"
                          : a.days <= 7
                            ? "h-4 w-4 text-warning"
                            : "h-4 w-4 text-muted-foreground"
                      }
                    />
                    <div>
                      <p className="text-sm font-medium">{a.label}</p>
                      <p className="text-xs text-muted-foreground">{a.kind}</p>
                    </div>
                  </div>
                  <Badge variant={a.days < 0 ? "destructive" : a.days <= 7 ? "warning" : "secondary"}>
                    {a.days < 0 ? `${Math.abs(a.days)}d overdue` : `${a.days}d left`}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
