import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatNumber } from "@/lib/format";
import type { FunnelStage } from "@/types";

const stageTones = [
  "var(--airmail)",
  "var(--brass)",
  "var(--primary)",
  "var(--chart-5)",
  "var(--success)",
];

export function OutcomeFunnel({ stages }: { stages: FunnelStage[] }) {
  const max = Math.max(...stages.map((stage) => stage.value), 1);

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle>Outcome funnel</CardTitle>
        <p className="text-[12px] text-muted-foreground">
          How far every delivered application has moved.
        </p>
      </CardHeader>
      <CardContent className="space-y-3.5">
        {stages.map((stage, index) => {
          const width = Math.max(4, (stage.value / max) * 100);
          return (
            <div key={stage.label}>
              <div className="mb-1.5 flex items-center justify-between text-[11px]">
                <span className="font-medium text-foreground">{stage.label}</span>
                <span className="tabular-nums text-muted-foreground">
                  {formatNumber(stage.value)}
                </span>
              </div>
              <div className="h-2 w-full bg-muted">
                <div
                  className="h-2 transition-all"
                  style={{
                    width: `${width}%`,
                    backgroundColor:
                      stageTones[index % stageTones.length] ?? stage.color,
                  }}
                />
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
