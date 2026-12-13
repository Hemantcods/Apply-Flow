import { cn } from "@/lib/utils";

/**
 * ApplyFlow wordmark. The mark is a postage stamp with an envelope inside —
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
      <span className="relative flex size-8 shrink-0 items-center justify-center">
        <svg
          className="size-8 shrink-0"
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <rect x="2" y="6" width="40" height="40" rx="6" fill="#184735" />
          <rect x="36" y="2" width="10" height="10" rx="1.5" fill="#B44332" />
          <path
            d="M12 19C12 17.8954 12.8954 17 14 17H30C31.1046 17 32 17.8954 32 19V27.5M12 19V31C12 32.1046 12.8954 33 14 33H29"
            stroke="#FAF8F4"
            strokeWidth={2.2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M12.5 18L22 25.5L31.5 18"
            stroke="#FAF8F4"
            strokeWidth={2.2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M27.5 29.5L31 33L27.5 36.5"
            stroke="#FAF8F4"
            strokeWidth={2.2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      {showWordmark ? (
        <span
          className={cn(
            "font-display text-[20px] font-semibold leading-none tracking-[-0.02em]",
            light ? "text-[#f2f0e5]" : "text-foreground",
          )}
        >
          ApplyFlow
        </span>
      ) : null}
    </span>
  );
}
