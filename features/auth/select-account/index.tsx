import { Suspense } from "react"

import { AuthLayout } from "@/layouts/auth"
import { BrowserAccounts } from "@/components/auth/browser-accounts"
import { LoadingScreen } from "@/components/shared/loading"

export default function Page() {
  return (
    <Suspense fallback={<LoadingScreen />}>
      <AuthLayout
        className=""
        title="Choose an account"
        description="Continue with an account or add another Gorth account."
      >
        <BrowserAccounts />
      </AuthLayout>
    </Suspense>
  )
}
