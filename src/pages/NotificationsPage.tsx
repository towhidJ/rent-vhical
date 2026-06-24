import { RefreshCw, Check, Trash2, Bell, AlertTriangle } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/shared/EmptyState";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import { supabase } from "@/lib/supabase";
import { useList, useMutate } from "@/hooks/useCrud";
import { daysUntil, formatDate, humanize } from "@/lib/utils";
import type {
  Driver,
  Loan,
  LoanInstallment,
  Notification,
  NotificationType,
  Vehicle,
} from "@/types/db";

export function NotificationsPage() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const { data: notifications = [], isLoading } = useList<Notification>("notifications", { orderBy: "due_date", ascending: true });
  const { data: vehicles = [] } = useList<Vehicle>("vehicles");
  const { data: drivers = [] } = useList<Driver>("drivers");
  const { data: loans = [] } = useList<Loan>("loans");
  const { data: installments = [] } = useList<LoanInstallment>("loan_installments");
  const { remove } = useMutate("notifications", "Notification");

  async function markRead(id: string) {
    await supabase.from("notifications").update({ is_read: true }).eq("id", id);
    qc.invalidateQueries({ queryKey: ["notifications"] });
  }

  async function markAllRead() {
    await supabase.from("notifications").update({ is_read: true }).eq("is_read", false);
    qc.invalidateQueries({ queryKey: ["notifications"] });
  }

  /** Scan documents/licenses/loans for items expiring within 30 days and upsert notifications. */
  async function generate() {
    const rows: {
      type: NotificationType;
      title: string;
      message: string;
      due_date: string;
      ref_table: string;
      ref_id: string;
    }[] = [];

    const add = (
      type: NotificationType,
      title: string,
      date: string | null,
      ref_table: string,
      ref_id: string,
    ) => {
      const d = daysUntil(date);
      if (date && d !== null && d <= 30) {
        rows.push({
          type,
          title,
          message: d < 0 ? `Expired ${Math.abs(d)} days ago` : `Due in ${d} days (${formatDate(date)})`,
          due_date: date,
          ref_table,
          ref_id,
        });
      }
    };

    vehicles.forEach((v) => {
      add("tax_token_expiry", `${v.vehicle_code}: Tax token expiring`, v.tax_token_expiry, "vehicles", v.id);
      add("fitness_expiry", `${v.vehicle_code}: Fitness expiring`, v.fitness_expiry, "vehicles", v.id);
      add("insurance_expiry", `${v.vehicle_code}: Insurance expiring`, v.insurance_expiry, "vehicles", v.id);
      add("route_permit_expiry", `${v.vehicle_code}: Route permit expiring`, v.route_permit_expiry, "vehicles", v.id);
    });
    drivers.forEach((dr) => {
      add("driver_license_expiry", `${dr.name}: License expiring`, dr.license_expiry, "drivers", dr.id);
    });
    loans.forEach((l) => {
      const paid = installments.filter((i) => i.loan_id === l.id).reduce((s, i) => s + Number(i.amount), 0);
      if (paid < Number(l.total_amount)) {
        add("loan_installment_due", `${l.lender_name}: Installment due`, l.end_date, "loans", l.id);
      }
    });

    if (rows.length === 0) {
      toast({ title: "All clear", description: "No upcoming expiries within 30 days.", variant: "success" });
      return;
    }

    // Avoid duplicates: clear existing unread auto alerts first.
    await supabase.from("notifications").delete().eq("is_read", false);
    const { error } = await supabase.from("notifications").insert(rows);
    if (error) {
      toast({ title: "Could not generate", description: error.message, variant: "error" });
    } else {
      toast({ title: `${rows.length} alert(s) generated`, variant: "success" });
      qc.invalidateQueries({ queryKey: ["notifications"] });
    }
  }

  const unread = notifications.filter((n) => !n.is_read);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifications"
        description="Document expiries, license renewals and loan dues."
        actions={
          <div className="flex gap-2">
            <Button variant="outline" onClick={markAllRead} disabled={unread.length === 0}>
              <Check className="h-4 w-4" /> Mark all read
            </Button>
            <Button onClick={generate}>
              <RefreshCw className="h-4 w-4" /> Generate Alerts
            </Button>
          </div>
        }
      />

      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-16 rounded-xl" />)}
        </div>
      ) : notifications.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <EmptyState message="No notifications. Click 'Generate Alerts' to scan for upcoming expiries.">
              <Bell className="h-4 w-4" />
            </EmptyState>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {notifications.map((n) => {
            const d = daysUntil(n.due_date);
            const overdue = d !== null && d < 0;
            return (
              <Card key={n.id} className={n.is_read ? "opacity-60" : ""}>
                <CardContent className="flex items-center justify-between gap-4 py-4">
                  <div className="flex items-center gap-3">
                    <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${overdue ? "bg-destructive/15 text-destructive" : "bg-warning/15 text-warning"}`}>
                      <AlertTriangle className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-sm font-medium">{n.title}</p>
                      <p className="text-xs text-muted-foreground">{n.message}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={overdue ? "destructive" : "warning"}>{humanize(n.type)}</Badge>
                    {!n.is_read && (
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => markRead(n.id)} title="Mark read">
                        <Check className="h-4 w-4" />
                      </Button>
                    )}
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => remove.mutate(n.id)} title="Delete">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
