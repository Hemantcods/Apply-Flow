import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CompanyMark } from "@/components/brand/company-mark";
import { formatNumber } from "@/lib/format";

export function TopCompanies({
  companies,
}: {
  companies: { name: string; count: number; color: string }[];
}) {
  const max = Math.max(...companies.map((company) => company.count), 1);

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle>Top companies</CardTitle>
        <p className="text-[12px] text-muted-foreground">
          Where your applications are concentrated.
        </p>
      </CardHeader>
      <CardContent className="space-y-3">
        {companies.map((company, index) => (
          <div key={company.name} className="flex items-center gap-3">
            <span className="w-3 font-mono text-[10px] text-muted-foreground/70">
              {String(index + 1).padStart(2, "0")}
            </span>
            <CompanyMark
              name={company.name}
              color={company.color}
              className="size-6 text-[12px]"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between text-[12px]">
                <span className="truncate font-medium text-foreground">
                  {company.name}
                </span>
                <span className="tabular-nums text-muted-foreground">
                  {formatNumber(company.count)}
                </span>
              </div>
              <div className="mt-1 h-1 w-full bg-muted">
                <div
                  className="h-1 bg-primary"
                  style={{
                    width: `${Math.max(8, (company.count / max) * 100)}%`,
                    opacity: 1 - index * 0.12,
                  }}
                />
              </div>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
