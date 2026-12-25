import { Suspense } from "react"

import { LoadingScreen } from "@/components/shared/loading"
import ConsentPage from "@/features/auth/consent/components/consent"

export default function Page() {
  return (
    <Suspense fallback={<LoadingScreen />}>
      <ConsentPage />
    </Suspense>
  )
}
