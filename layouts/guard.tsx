import "server-only"

import { redirect } from "next/navigation"
import { rawGetSession } from "@/services/session"
import {
  canAccessDashboard,
  getDashboardPath,
  isAdminRole,
  type DashboardRole,
} from "@/utils/formatter"

export async function requireDashboardSession(role: DashboardRole) {
  const session = await rawGetSession()
  if (!session?.user) redirect(`/auth/sign-in?return_to=%2F${role}`)
  if (!canAccessDashboard(session.user.role, role))
    redirect(getDashboardPath(session.user.role))
  return session
}

export async function requireAdminPageSession({
  unauthenticated = "/",
  forbidden = "/settings",
}: {
  unauthenticated?: string
  forbidden?: string
} = {}) {
  const session = await rawGetSession()
  if (!session?.user) redirect(unauthenticated)
  if (!isAdminRole(session.user.role)) redirect(forbidden)
  return session
}
