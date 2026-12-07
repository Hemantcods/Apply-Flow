import type { LucideIcon } from "lucide-react";
import type * as React from "react";

import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const accents = {
  primary: {
    bar: "bg-primary",
    icon: "border-primary/25 bg-primary/[0.07] text-primary",
  },
  airmail: {
    bar: "bg-airmail",
    icon: "border-airmail/25 bg-airmail/[0.07] text-airmail",
  },
  brass: {
    bar: "bg-brass",
    icon: "border-brass/30 bg-brass/[0.07] text-brass",
  },
  stamp: {
    bar: "bg-stamp",
    icon: "border-stamp/25 bg-stamp/[0.07] text-stamp",
  },
} as const;

export function StatCard({
  label,
  value,
  icon: Icon,
  hint,
  accent = "primary",
  className,
}: {
  label: string;
  value: React.ReactNode;
  icon: LucideIcon;
  hint?: React.ReactNode;
  accent?: keyof typeof accents;
  className?: string;
}) {
  const tone = accents[accent];

  return (
    <Card className={cn("relative overflow-hidden", className)}>
      <span className={cn("absolute inset-x-0 top-0 h-[2px]", tone.bar)} />
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <p className="pt-0.5 text-[11px] tracking-[0.1em] text-muted-foreground">
            {label}
          </p>
          <span
            className={cn(
              "flex size-8 shrink-0 items-center justify-center border",
              tone.icon,
            )}
          >
            <Icon className="size-4" />
          </span>
        </div>
        <p className="mt-3 font-display text-[34px] leading-none text-foreground">
          {value}
        </p>
        {hint ? (
          <div className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
            {hint}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
