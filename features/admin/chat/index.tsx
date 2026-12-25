import Link from "next/link";

import { ExternalLink } from "@gorth-com/primitive/cores/lucide";

import { Button } from "@gorth-com/primitive/custom/button";

export default function Page() {
  return (
    <div className="flex h-full flex-col gap-2">
      <div className="flex items-center justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <h1 className="text-sm leading-none font-medium">Chat preview</h1>
          <p className="text-muted-foreground text-sm">
            This iframe shows the standalone chat screen. Open it in full screen
            for a better view.
          </p>
        </div>
        <Button
          variant="ghost"
          size="icon"
          nativeButton={false}
          render={
            <Link
              href="/admin/chat/full"
              target="_blank"
              rel="noreferrer"
              prefetch={false}
              aria-label="Open chat in new tab"
            />
          }
        >
          <ExternalLink />
        </Button>
      </div>

      <iframe
        src="/admin/chat/full"
        title="Chat preview"
        className="bg-background min-h-0 flex-1 rounded-lg border"
      />
    </div>
  );
}
