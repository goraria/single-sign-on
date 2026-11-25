import { toast } from "@gorth-com/primitive/custom/toast";

export function showSubmittedData(
  data: unknown,
  title = "You submitted the following values:",
) {
  toast.add({
    type: "info",
    title,
    description: (
      <pre className="mt-2 w-full overflow-x-auto rounded-md bg-slate-950 p-4">
        <code className="text-white">{JSON.stringify(data, null, 2)}</code>
      </pre>
    ),
  });
}
