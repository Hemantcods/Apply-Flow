import { cn } from "@/lib/utils";

/**
 * A neutral, stamped initial for a company with its brand colour kept as a
 * single rule underneath — a postal mark rather than a saturated app icon.
 */
export function CompanyMark({
  name,
  color = "var(--border)",
  className,
  tone = "default",
}: {
  name: string;
  color?: string;
  className?: string;
  tone?: "default" | "dark";
}) {
  const dark = tone === "dark";

  return (
    <span
      className={cn(
        "relative flex size-8 shrink-0 items-center justify-center overflow-hidden border font-display text-[13px] leading-none",
        dark
          ? "border-white/20 bg-white/[0.06] text-white/90"
          : "border-border bg-background text-foreground",
        className,
      )}
    >
      {name.slice(0, 1)}
      <span
        className="absolute inset-x-0 bottom-0 h-[2px]"
        style={{ backgroundColor: color }}
      />
    </span>
  );
}
