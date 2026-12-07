import { cn } from "@/lib/utils";

/**
 * JobPilot wordmark. The mark is a postage stamp with an envelope inside —
 * a dispatch artifact, not a generic gradient app icon.
 */
export function Logo({
  className,
  showWordmark = true,
  tone = "default",
}: {
  className?: string;
  showWordmark?: boolean;
  tone?: "default" | "light";
}) {
  const light = tone === "light";

  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <span
        className={cn(
          "relative flex size-8 shrink-0 items-center justify-center rounded-[2px] border-[1.5px]",
          light
            ? "border-[#e9e7d8] bg-[#e9e7d8] text-[#102b22]"
            : "border-primary bg-primary text-primary-foreground",
        )}
      >
        <svg
          viewBox="0 0 24 24"
          className="size-[18px]"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.6}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect x="3" y="5.5" width="18" height="13" rx="0.5" />
          <path d="m3.5 6.4 8.5 6 8.5-6" />
          <path d="m4 18 5.6-6.6M20 18l-5.6-6.6" opacity="0.5" />
        </svg>
        <span
          className={cn(
            "absolute -right-[3px] -top-[3px] size-1.5",
            light ? "bg-[#d7b36a]" : "bg-stamp",
          )}
        />
      </span>
      {showWordmark ? (
        <span
          className={cn(
            "font-display text-[20px] font-semibold leading-none tracking-[-0.02em]",
            light ? "text-[#f2f0e5]" : "text-foreground",
          )}
        >
          JobPilot
        </span>
      ) : null}
    </span>
  );
}
