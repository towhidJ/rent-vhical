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
import { useMutate } from "@/hooks/useCrud";
import { PAYMENT_METHODS } from "@/lib/constants";
import { todayISO } from "@/lib/utils";
import type { RentCollection, Rental } from "@/types/db";

const schema = z.object({
  rental_id: z.string().min(1, "Required"),
  collection_date: z.string().min(1, "Required"),
  amount: z.coerce.number().min(0),
  payment_method: z.enum(["cash", "bank", "mobile_banking"]),
  notes: z.string().optional(),
});
type FormValues = z.input<typeof schema>;

export function CollectionForm({
  open,
  onOpenChange,
  collection,
  rentals,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  collection?: RentCollection | null;
  rentals: Rental[];
}) {
  const { create, update } = useMutate("rent_collections", "Collection");
  const { register, handleSubmit, reset, setValue, watch, formState: { errors } } =
    useForm<FormValues>({ resolver: zodResolver(schema) });

  useEffect(() => {
    if (open) {
      reset(
        collection
          ? ({ ...collection } as unknown as FormValues)
          : ({ collection_date: todayISO(), payment_method: "cash", amount: 0 } as unknown as FormValues),
      );
    }
  }, [open, collection, reset]);

  async function onSubmit(values: FormValues) {
    if (collection) await update.mutateAsync({ id: collection.id, values });
    else await create.mutateAsync(values);
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{collection ? "Edit Collection" : "Record Collection"}</DialogTitle>
          <DialogDescription>Daily rent collected from a driver.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Field label="Rental" required error={errors.rental_id?.message}>
            <Select value={watch("rental_id")} onValueChange={(v) => setValue("rental_id", v)}>
              <SelectTrigger><SelectValue placeholder="Select active rental" /></SelectTrigger>
              <SelectContent>
                {rentals.map((r) => (
                  <SelectItem key={r.id} value={r.id}>
                    {r.vehicle?.vehicle_code} — {r.driver?.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Collection Date" required error={errors.collection_date?.message}>
              <Input type="date" {...register("collection_date")} />
            </Field>
            <Field label="Amount" required error={errors.amount?.message}>
              <Input type="number" step="0.01" {...register("amount")} />
            </Field>
            <Field label="Payment Method" required>
              <Select value={watch("payment_method")} onValueChange={(v) => setValue("payment_method", v as FormValues["payment_method"])}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {PAYMENT_METHODS.map((o) => (
                    <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          </div>
          <Field label="Notes">
            <Textarea {...register("notes")} rows={2} />
          </Field>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={create.isPending || update.isPending}>
              {collection ? "Save" : "Record"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
