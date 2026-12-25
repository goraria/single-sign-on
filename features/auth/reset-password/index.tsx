import { Suspense } from "react"
import Link from "next/link"

import { ResetPasswordForm } from "@/components/auth/reset-password-form"
import { LoadingScreen } from "@/components/shared/loading"
import { AuthLayout } from "@/layouts/auth"

export default function Page() {
  return (
    <Suspense fallback={<LoadingScreen />}>
      <AuthLayout
        title="Reset your password"
        description="Choose a new password for your Gorth account."
        footer={
          <Link
            href="/auth/sign-in"
            className="text-foreground font-medium underline-offset-4 hover:underline"
          >
            Back to sign in
          </Link>
        }
      >
        <ResetPasswordForm />
      </AuthLayout>
    </Suspense>
  )
}
