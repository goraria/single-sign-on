import { cn } from "@gorth-com/primitive/cores/cn";
import { Spinner } from "@gorth-com/primitive/pattern/spinner";

export function TableLoading() {
  return (
    <div
      role="status"
      aria-label="Loading data"
      className="flex min-h-[543px] items-center justify-center"
    >
      <Spinner aria-hidden="true" size={32} variant="infinite" />
    </div>
  );
}

export function LoadingScreen({ className }: { className?: string }) {
  return (
    <div
      aria-label="Loading"
      aria-live="polite"
      className={cn(
        className,
        "fixed inset-0 z-[9999] flex h-[100vh] min-h-[100vh] w-screen items-center justify-center overflow-hidden bg-transparent",
      )}
      role="status"
      style={{ height: "100vh", minHeight: "100vh" }}
    >
      <Spinner aria-hidden="true" size={32} variant="infinite" />
      <span className="sr-only">Loading...</span>
    </div>
  );
}
