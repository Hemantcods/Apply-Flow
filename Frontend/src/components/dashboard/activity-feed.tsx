import {
  CalendarCheck2,
  FilePenLine,
  MailCheck,
  Radar,
  Reply,
  type LucideIcon,
} from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { activities } from "@/data/mock";
import { timeAgo } from "@/lib/format";
import type { ActivityType } from "@/types";

const meta: Record<ActivityType, { icon: LucideIcon; className: string }> = {
  sent: { icon: MailCheck, className: "text-airmail" },
  reply: { icon: Reply, className: "text-primary" },
  interview: { icon: CalendarCheck2, className: "text-brass" },
  tailor: { icon: FilePenLine, className: "text-primary" },
  scrape: { icon: Radar, className: "text-airmail" },
};

export function ActivityFeed() {
  return (
    <Card className="h-full">
      <CardHeader className="border-b border-border/70 pb-3">
        <CardTitle>Recent activity</CardTitle>
        <p className="text-[12px] text-muted-foreground">
          The latest events on the desk.
        </p>
      </CardHeader>
      <CardContent className="pt-1">
        <div>
          {activities.slice(0, 7).map((activity) => {
            const { icon: Icon, className } = meta[activity.type];
            return (
              <div
                key={activity.id}
                className="ledger-row flex gap-3 py-2.5"
              >
                <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center border border-border bg-background">
                  <Icon className={`size-3.5 ${className}`} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-medium text-foreground">
                    {activity.title}
                  </p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {activity.description}
                  </p>
                </div>
                <span className="shrink-0 text-[10px] text-muted-foreground">
                  {timeAgo(activity.at)}
                </span>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
