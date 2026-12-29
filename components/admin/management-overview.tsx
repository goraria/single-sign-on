import { Badge } from "@gorth-com/primitive/base/badge";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@gorth-com/primitive/base/card";
import { Skeleton } from "@gorth-com/primitive/base/skeleton";
import type { AdminStatistics } from "@/utils/interface";
import { adminMetricCards } from "@/utils/renderer";

export function ManagementOverview<K extends keyof AdminStatistics>({
  section,
  data,
  loading,
}: {
  section: K;
  data?: AdminStatistics[K];
  loading: boolean;
}) {
  return (
    <section
      aria-label="Summary"
      aria-busy={loading}
      className="grid min-w-0 gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      {adminMetricCards[section].map(({ key, label, description, icon: Icon, intent }) => {
        const value = data?.[key];
        return (
          <Card key={label} className="gap-3">
            <CardHeader>
              <CardTitle>{label}</CardTitle>
              <CardAction>
                <Icon aria-hidden="true" className="size-5 text-muted-foreground" />
              </CardAction>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              <div className="flex min-h-9 flex-wrap items-center gap-3">
                {loading ? (
                  <Skeleton className="h-8 w-20" />
                ) : typeof value === "number" ? (
                  <>
                    <span className="text-3xl leading-none tracking-tight tabular-nums wrap-anywhere">
                      {value.toLocaleString("en-US")}
                    </span>
                    {intent && data && data.total > 0 ? (
                      <Badge variant="label" intent={intent}>
                        {(value / data.total).toLocaleString("en-US", {
                          style: "percent",
                          maximumFractionDigits: 1,
                        })}
                      </Badge>
                    ) : null}
                  </>
                ) : (
                  <span aria-label="Unavailable">—</span>
                )}
              </div>
              <CardDescription>{description}</CardDescription>
            </CardContent>
          </Card>
        );
      })}
    </section>
  );
}
