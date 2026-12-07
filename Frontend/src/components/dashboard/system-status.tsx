import {
  BrainCircuit,
  Database,
  Link2,
  MailCheck,
  type LucideIcon,
} from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { systemStatus } from "@/data/mock";
import { timeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";

const rows: {
  label: string;
  detail: string;
  status: "ok" | "warn";
  icon: LucideIcon;
}[] = [
  {
    label: "LinkedIn session",
    detail: systemStatus.linkedin === "connected" ? "Connected" : "Needs attention",
    status: systemStatus.linkedin === "connected" ? "ok" : "warn",
    icon: Link2,
  },
  {
    label: "Gmail sender",
    detail: systemStatus.gmail === "connected" ? "Connected" : "Error",
    status: systemStatus.gmail === "connected" ? "ok" : "warn",
    icon: MailCheck,
  },
  {
    label: "AI extraction",
    detail: systemStatus.ai === "operational" ? "Operational" : "Degraded",
    status: systemStatus.ai === "operational" ? "ok" : "warn",
    icon: BrainCircuit,
  },
  {
    label: "MongoDB",
    detail: "Connected",
    status: "ok",
    icon: Database,
  },
];

export function SystemStatusCard() {
  return (
    <Card className="h-full">
      <CardHeader className="border-b border-border/70 pb-3">
        <div className="flex items-center justify-between">
          <CardTitle>Desk status</CardTitle>
          <span className="stamp-mark -rotate-1 border-success px-2 py-0.5 text-[10px] text-success">
            Healthy
          </span>
        </div>
        <p className="text-[12px] text-muted-foreground">
          Checked {timeAgo(systemStatus.lastCheckedAt)}
        </p>
      </CardHeader>
      <CardContent className="pt-1">
        <div>
          {rows.map((row) => {
            const Icon = row.icon;
            return (
              <div
                key={row.label}
                className="ledger-row flex items-center gap-3 py-2.5"
              >
                <Icon className="size-4 shrink-0 text-muted-foreground" />
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-medium text-foreground">
                    {row.label}
                  </p>
                  <p className="text-[11px] text-muted-foreground">{row.detail}</p>
                </div>
                <span
                  className={cn(
                    "flex items-center gap-1.5 text-[10px]",
                    row.status === "ok" ? "text-success" : "text-warning",
                  )}
                >
                  <span
                    className={cn(
                      "size-1.5 rounded-full",
                      row.status === "ok" ? "bg-success" : "bg-warning",
                    )}
                  />
                  {row.status === "ok" ? "Ready" : "Check"}
                </span>
              </div>
            );
          })}
        </div>
        <p className="mt-3 border border-border bg-muted/40 px-3 py-2 text-[11px] leading-relaxed text-muted-foreground">
          Demo data. Service checks are simulated and not connected to the backend.
        </p>
      </CardContent>
    </Card>
  );
}
