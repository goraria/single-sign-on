import { Plus } from "@gorth-com/primitive/cores/lucide";

import { Button } from "@gorth-com/primitive/custom/button";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@gorth-com/primitive/custom/select";

import { AttendanceOverview } from "./_components/attendance-overview";
import { EmployeeTenure } from "./_components/employee-tenure";
import { GenderDistribution } from "./_components/gender-distribution";
import { HiringPipeline } from "./_components/hiring-pipeline";
import { KpiCards } from "./_components/kpi-cards";
import { OvertimeOverview } from "./_components/overtime-overview";
import { departments } from "./_data/data";

export default function HrDashboard() {
  return (
    <div className="flex flex-col gap-4">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl leading-none tracking-tight">HR overview</h1>
          <p className="text-muted-foreground text-sm">
            Sample workforce, attendance, and hiring data.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select
            disabled
            defaultValue="all"
            items={[
              { value: "all", label: "All departments" },
              ...departments.map((department) => ({
                value: department,
                label: department,
              })),
            ]}
          >
            <SelectTrigger size="sm" aria-label="Department">
              <SelectValue />
            </SelectTrigger>
            <SelectContent alignItemWithTrigger={false} align="end">
              <SelectGroup>
                <SelectItem value="all">All departments</SelectItem>
                {departments.map((department) => (
                  <SelectItem key={department} value={department}>
                    {department}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
          <Button type="button" size="sm" disabled>
            <Plus data-icon="inline-start" />
            Add employee
          </Button>
        </div>
      </header>
      <KpiCards />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <AttendanceOverview />
        <OvertimeOverview />
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        <EmployeeTenure />
        <GenderDistribution />
        <HiringPipeline />
      </div>
    </div>
  );
}
