import type { Metadata } from "next"

import DemoPageFeature from "@/features/demo"
import { ServiceHealth } from "@/features/demo/shared"

export const metadata: Metadata = {
  title: "Demo",
}

export default function DemoPage() {
  return (
    <main className="grid grid-cols-1 lg:grid-cols-3">
      <div className="min-w-0 lg:col-span-2">
        <DemoPageFeature />
      </div>
      <ServiceHealth />
    </main>
  )
}
