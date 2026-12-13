import { Card, CardContent } from "@/components/ui/card";

function Bar({ className }: { className?: string }) {
  return (
    <span
      className={
        "block animate-pulse rounded-[2px] bg-muted " + (className ?? "")
      }
    />
  );
}

export default function DashboardLoading() {
  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Bar className="h-3 w-20" />
        <Bar className="h-8 w-64" />
        <Bar className="h-4 w-full max-w-xl" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Card key={index}>
            <CardContent className="space-y-3 p-4">
              <Bar className="h-3 w-24" />
              <Bar className="h-7 w-16" />
              <Bar className="h-3 w-32" />
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardContent className="flex gap-3 p-4">
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={index} className="flex-1 space-y-2">
              <Bar className="h-2.5 w-12" />
              <Bar className="h-5 w-20" />
            </div>
          ))}
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardContent className="p-4">
            <Bar className="h-[260px] w-full" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="space-y-3 p-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <Bar key={index} className="h-10 w-full" />
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
