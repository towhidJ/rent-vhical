import type { ReactNode } from "react";
import { Inbox } from "lucide-react";

export function EmptyState({
  message = "No records found",
  children,
}: {
  message?: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
        <Inbox className="h-6 w-6 text-muted-foreground" />
      </div>
      <p className="text-sm text-muted-foreground">{message}</p>
      {children}
    </div>
  );
}
