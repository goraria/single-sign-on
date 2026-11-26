import { Suspense } from "react"
import { LoadingScreen } from "@/features/shared/loading"
import { DashboardRedirect } from "@/features/dashboard/role/redirect"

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
