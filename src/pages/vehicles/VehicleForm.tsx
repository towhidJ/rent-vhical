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
import { FileUpload } from "@/components/shared/FileUpload";
import { useMutate } from "@/hooks/useCrud";
import { VEHICLE_TYPES, VEHICLE_STATUSES } from "@/lib/constants";
import type { Garage, Vehicle } from "@/types/db";

const schema = z.object({
  vehicle_code: z.string().min(1, "Required"),
  vehicle_type: z.enum(["cng", "auto_rickshaw", "mini_truck", "pickup", "covered_van", "private"]),
  name: z.string().min(1, "Required"),
  registration_number: z.string().optional(),
  chassis_number: z.string().optional(),
  engine_number: z.string().optional(),
  model_year: z.coerce.number().int().min(1980).max(2100).optional().or(z.literal("")),
  color: z.string().optional(),
  purchase_date: z.string().optional(),
  purchase_price: z.coerce.number().min(0).optional().or(z.literal("")),
  seller_name: z.string().optional(),
  seller_phone: z.string().optional(),
  status: z.enum(["active", "on_rent", "maintenance", "garage", "sold"]),
  garage_id: z.string().optional(),
  image_url: z.string().nullable().optional(),
  tax_token_expiry: z.string().optional(),
  fitness_expiry: z.string().optional(),
  insurance_expiry: z.string().optional(),
  route_permit_expiry: z.string().optional(),
});

type FormValues = z.input<typeof schema>;

function clean(values: FormValues) {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(values)) {
    out[k] = v === "" ? null : v;
  }
  return out;
}

export function VehicleForm({
  open,
  onOpenChange,
  vehicle,
  garages,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  vehicle?: Vehicle | null;
  garages: Garage[];
}) {
  const { create, update } = useMutate("vehicles", "Vehicle");
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  useEffect(() => {
    if (open) {
      reset(
        vehicle
          ? ({ ...vehicle } as unknown as FormValues)
          : ({ status: "active", vehicle_type: "cng" } as FormValues),
      );
    }
  }, [open, vehicle, reset]);

  async function onSubmit(values: FormValues) {
    const payload = clean(values);
    if (vehicle) {
      await update.mutateAsync({ id: vehicle.id, values: payload });
    } else {
      await create.mutateAsync(payload);
    }
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{vehicle ? "Edit Vehicle" : "Add Vehicle"}</DialogTitle>
          <DialogDescription>Vehicle details, purchase info and document expiry.</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Vehicle Code" required error={errors.vehicle_code?.message}>
              <Input {...register("vehicle_code")} placeholder="VH-001" />
            </Field>
            <Field label="Vehicle Type" required>
              <Select value={watch("vehicle_type")} onValueChange={(v) => setValue("vehicle_type", v as FormValues["vehicle_type"])}>
                <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>
                  {VEHICLE_TYPES.map((o) => (
                    <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Vehicle Name" required error={errors.name?.message}>
              <Input {...register("name")} placeholder="CNG Green 01" />
            </Field>
            <Field label="Registration Number">
              <Input {...register("registration_number")} />
            </Field>
            <Field label="Chassis Number">
              <Input {...register("chassis_number")} />
            </Field>
            <Field label="Engine Number">
              <Input {...register("engine_number")} />
            </Field>
            <Field label="Model Year">
              <Input type="number" {...register("model_year")} placeholder="2021" />
            </Field>
            <Field label="Color">
              <Input {...register("color")} />
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Purchase Date">
              <Input type="date" {...register("purchase_date")} />
            </Field>
            <Field label="Purchase Price">
              <Input type="number" step="0.01" {...register("purchase_price")} />
            </Field>
            <Field label="Seller Name">
              <Input {...register("seller_name")} />
            </Field>
            <Field label="Seller Phone">
              <Input {...register("seller_phone")} />
            </Field>
            <Field label="Status" required>
              <Select value={watch("status")} onValueChange={(v) => setValue("status", v as FormValues["status"])}>
                <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>
                  {VEHICLE_STATUSES.map((o) => (
                    <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Garage">
              <Select value={watch("garage_id") ?? ""} onValueChange={(v) => setValue("garage_id", v)}>
                <SelectTrigger><SelectValue placeholder="None" /></SelectTrigger>
                <SelectContent>
                  {garages.map((g) => (
                    <SelectItem key={g.id} value={g.id}>{g.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Tax Token Expiry">
              <Input type="date" {...register("tax_token_expiry")} />
            </Field>
            <Field label="Fitness Expiry">
              <Input type="date" {...register("fitness_expiry")} />
            </Field>
            <Field label="Insurance Expiry">
              <Input type="date" {...register("insurance_expiry")} />
            </Field>
            <Field label="Route Permit Expiry">
              <Input type="date" {...register("route_permit_expiry")} />
            </Field>
          </div>

          <Field label="Vehicle Image">
            <FileUpload
              bucket="vehicles"
              value={watch("image_url")}
              onChange={(url) => setValue("image_url", url)}
            />
          </Field>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={create.isPending || update.isPending}>
              {vehicle ? "Save changes" : "Add vehicle"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
