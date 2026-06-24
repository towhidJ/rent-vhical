import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Field } from "@/components/shared/Field";
import { useMutate } from "@/hooks/useCrud";
import { todayISO } from "@/lib/utils";
import type { Driver, Rental, Vehicle } from "@/types/db";

const schema = z.object({
  vehicle_id: z.string().min(1, "Required"),
  driver_id: z.string().min(1, "Required"),
  start_date: z.string().min(1, "Required"),
  end_date: z.string().optional(),
  daily_rent: z.coerce.number().min(0),
  advance_amount: z.coerce.number().min(0).optional().or(z.literal("")),
  security_amount: z.coerce.number().min(0).optional().or(z.literal("")),
});
type FormValues = z.input<typeof schema>;

export function RentalForm({
  open,
  onOpenChange,
  rental,
  vehicles,
  drivers,
  activeVehicleIds,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  rental?: Rental | null;
  vehicles: Vehicle[];
  drivers: Driver[];
  activeVehicleIds: Set<string>;
}) {
  const { create, update } = useMutate("rentals", "Rental");
  const { register, handleSubmit, reset, setValue, watch, formState: { errors } } =
    useForm<FormValues>({ resolver: zodResolver(schema) });

  useEffect(() => {
    if (open) {
      reset(
        rental
          ? ({ ...rental } as unknown as FormValues)
          : ({ start_date: todayISO(), daily_rent: 0 } as unknown as FormValues),
      );
    }
  }, [open, rental, reset]);

  // Vehicles available for a NEW rental: not currently on an active rental.
  const availableVehicles = vehicles.filter(
    (v) => rental?.vehicle_id === v.id || !activeVehicleIds.has(v.id),
  );

  async function onSubmit(values: FormValues) {
    const payload: Record<string, unknown> = {
      ...values,
      end_date: values.end_date || null,
      advance_amount: values.advance_amount === "" ? 0 : values.advance_amount,
      security_amount: values.security_amount === "" ? 0 : values.security_amount,
    };
    if (rental) {
      await update.mutateAsync({ id: rental.id, values: payload });
    } else {
      await create.mutateAsync({ ...payload, status: "active" });
    }
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{rental ? "Edit Rental" : "New Rental"}</DialogTitle>
          <DialogDescription>Assign a vehicle to a driver.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Field label="Vehicle" required error={errors.vehicle_id?.message}>
            <Select value={watch("vehicle_id")} onValueChange={(v) => setValue("vehicle_id", v)}>
              <SelectTrigger><SelectValue placeholder="Select vehicle" /></SelectTrigger>
              <SelectContent>
                {availableVehicles.map((v) => (
                  <SelectItem key={v.id} value={v.id}>
                    {v.vehicle_code} — {v.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Driver" required error={errors.driver_id?.message}>
            <Select value={watch("driver_id")} onValueChange={(v) => setValue("driver_id", v)}>
              <SelectTrigger><SelectValue placeholder="Select driver" /></SelectTrigger>
              <SelectContent>
                {drivers
                  .filter((d) => d.status === "active" || d.id === rental?.driver_id)
                  .map((d) => (
                    <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Start Date" required error={errors.start_date?.message}>
              <Input type="date" {...register("start_date")} />
            </Field>
            <Field label="End Date">
              <Input type="date" {...register("end_date")} />
            </Field>
            <Field label="Daily Rent" required error={errors.daily_rent?.message}>
              <Input type="number" step="0.01" {...register("daily_rent")} />
            </Field>
            <Field label="Advance Amount">
              <Input type="number" step="0.01" {...register("advance_amount")} />
            </Field>
            <Field label="Security Amount">
              <Input type="number" step="0.01" {...register("security_amount")} />
            </Field>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={create.isPending || update.isPending}>
              {rental ? "Save changes" : "Create rental"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
