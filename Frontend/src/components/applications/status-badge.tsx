import { applicationStatusMeta } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { ApplicationStatus } from "@/types";

export function StatusBadge({
  status,
  className,
}: {
  status: ApplicationStatus;
  className?: string;
}) {
  const meta = applicationStatusMeta[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-[2px] border px-1.5 py-0.5 text-[11px] font-medium leading-4",
        meta.className,
        className,
      )}
    >
      <span className={cn("size-1.5", meta.dot)} />
      {meta.label}
    </span>
  );
}
