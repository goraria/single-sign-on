import { Skeleton } from "@gorth-com/primitive/default/skeleton";

export function DashboardPlaceholder({ title }: { title: string }) {
  return (
    <section className="flex min-h-0 flex-1" aria-label={title}>
      <Skeleton aria-hidden="true" className="min-h-0 flex-1" />
    </section>
  );
}
