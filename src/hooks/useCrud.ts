import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { useToast } from "@/components/ui/toast";

interface CrudOptions {
  /** PostgREST select string, e.g. "*, vehicle:vehicles(*)" */
  select?: string;
  /** order column */
  orderBy?: string;
  ascending?: boolean;
}

/** List query for a table. */
export function useList<T>(table: string, opts: CrudOptions = {}) {
  const { select = "*", orderBy = "created_at", ascending = false } = opts;
  return useQuery({
    queryKey: [table, "list", select, orderBy, ascending],
    queryFn: async (): Promise<T[]> => {
      const { data, error } = await supabase
        .from(table)
        .select(select)
        .order(orderBy, { ascending });
      if (error) throw error;
      return (data ?? []) as T[];
    },
  });
}

/** Insert/update/delete mutations for a table, with toasts + cache invalidation. */
export function useMutate(table: string, label = "Record") {
  const qc = useQueryClient();
  const { toast } = useToast();

  const invalidate = () => qc.invalidateQueries({ queryKey: [table] });

  const create = useMutation({
    mutationFn: async (values: Record<string, unknown>) => {
      const { error } = await supabase.from(table).insert(values);
      if (error) throw error;
    },
    onSuccess: () => {
      invalidate();
      toast({ title: `${label} created`, variant: "success" });
    },
    onError: (e) =>
      toast({ title: "Save failed", description: errMsg(e), variant: "error" }),
  });

  const update = useMutation({
    mutationFn: async ({ id, values }: { id: string; values: Record<string, unknown> }) => {
      const { error } = await supabase.from(table).update(values).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      invalidate();
      toast({ title: `${label} updated`, variant: "success" });
    },
    onError: (e) =>
      toast({ title: "Update failed", description: errMsg(e), variant: "error" }),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from(table).delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      invalidate();
      toast({ title: `${label} deleted`, variant: "success" });
    },
    onError: (e) =>
      toast({ title: "Delete failed", description: errMsg(e), variant: "error" }),
  });

  return { create, update, remove, invalidate };
}

function errMsg(e: unknown): string {
  if (e && typeof e === "object" && "message" in e) {
    return String((e as { message: unknown }).message);
  }
  return "Something went wrong.";
}
