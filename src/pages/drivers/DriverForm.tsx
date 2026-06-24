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
import { Textarea } from "@/components/ui/textarea";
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
import { DRIVER_STATUSES } from "@/lib/constants";
import type { Driver } from "@/types/db";

const schema = z.object({
  name: z.string().min(1, "Required"),
  father_name: z.string().optional(),
  mobile: z.string().optional(),
  address: z.string().optional(),
  nid_number: z.string().optional(),
  license_number: z.string().optional(),
  license_expiry: z.string().optional(),
  guarantor_name: z.string().optional(),
  guarantor_mobile: z.string().optional(),
  security_deposit: z.coerce.number().min(0).optional().or(z.literal("")),
  status: z.enum(["active", "blacklisted", "inactive"]),
  photo_url: z.string().nullable().optional(),
  nid_url: z.string().nullable().optional(),
  license_url: z.string().nullable().optional(),
});
type FormValues = z.input<typeof schema>;

function clean(values: FormValues) {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(values)) out[k] = v === "" ? null : v;
  return out;
}

export function DriverForm({
  open,
  onOpenChange,
  driver,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  driver?: Driver | null;
}) {
  const { create, update } = useMutate("drivers", "Driver");
  const { register, handleSubmit, reset, setValue, watch, formState: { errors } } =
    useForm<FormValues>({ resolver: zodResolver(schema) });

  useEffect(() => {
    if (open) {
      reset(
        driver
          ? ({ ...driver } as unknown as FormValues)
          : ({ status: "active" } as FormValues),
      );
    }
  }, [open, driver, reset]);

  async function onSubmit(values: FormValues) {
    const payload = clean(values);
    if (driver) await update.mutateAsync({ id: driver.id, values: payload });
    else await create.mutateAsync(payload);
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{driver ? "Edit Driver" : "Add Driver"}</DialogTitle>
          <DialogDescription>Driver profile, documents and security info.</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Driver Name" required error={errors.name?.message}>
              <Input {...register("name")} />
            </Field>
            <Field label="Father's Name">
              <Input {...register("father_name")} />
            </Field>
            <Field label="Mobile Number">
              <Input {...register("mobile")} placeholder="01XXXXXXXXX" />
            </Field>
            <Field label="NID Number">
              <Input {...register("nid_number")} />
            </Field>
            <Field label="Driving License Number">
              <Input {...register("license_number")} />
            </Field>
            <Field label="License Expiry Date">
              <Input type="date" {...register("license_expiry")} />
            </Field>
            <Field label="Status" required>
              <Select value={watch("status")} onValueChange={(v) => setValue("status", v as FormValues["status"])}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {DRIVER_STATUSES.map((o) => (
                    <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Security Deposit">
              <Input type="number" step="0.01" {...register("security_deposit")} />
            </Field>
          </div>

          <Field label="Address">
            <Textarea {...register("address")} rows={2} />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Guarantor Name">
              <Input {...register("guarantor_name")} />
            </Field>
            <Field label="Guarantor Mobile">
              <Input {...register("guarantor_mobile")} />
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Driver Photo">
              <FileUpload bucket="drivers" value={watch("photo_url")} onChange={(u) => setValue("photo_url", u)} />
            </Field>
            <Field label="NID Copy">
              <FileUpload bucket="drivers" accept="image/*,application/pdf" value={watch("nid_url")} onChange={(u) => setValue("nid_url", u)} />
            </Field>
            <Field label="License Copy">
              <FileUpload bucket="drivers" accept="image/*,application/pdf" value={watch("license_url")} onChange={(u) => setValue("license_url", u)} />
            </Field>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={create.isPending || update.isPending}>
              {driver ? "Save changes" : "Add driver"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
