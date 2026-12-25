import { ChartAreaInteractive } from "./components/chart-area-interactive";
import { OverviewTable } from "./components/data-table";
import { SectionCards } from "./components/section-cards";
import data from "./data/overview.json";

export default function AdminOverview() {
  return (
    <div className="@container/main flex min-w-0 flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl tracking-tight">Dashboard</h1>
        <p className="text-sm text-muted-foreground">
          Sample revenue, visitor metrics, and section activity.
        </p>
      </div>
      <SectionCards />
      <ChartAreaInteractive />
      <OverviewTable data={data} />
    </div>
  );
}
