import { Suspense } from "react"
import { LoadingScreen } from "@/components/shared/loading"
import { DashboardRedirect } from "@/features/dashboard/components/redirect"

export default function Page() {
  return (
    <>
      <LoadingScreen />
      <Suspense fallback={null}>
        <DashboardRedirect />
      </Suspense>
    </>
  )
}
