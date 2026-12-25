import { LogoutButton } from "@/components/auth/sign-out-element"
import { LoadingScreen } from "@/components/shared/loading"
import { Suspense } from "react"

import { AuthLayout } from "@/layouts/auth"

export default function ProtectedPage() {
  return (
    <Suspense fallback={<LoadingScreen />}>
      <AuthLayout
        title="Signed in"
        description="You are signed in to your Gorth account."
      >
        <LogoutButton />
      </AuthLayout>
    </Suspense>
  )
}
