"use client"

import { useAuth } from "@/hooks/use-auth"
import { visitor } from "@/utils/constant"
import type { NavigationUser } from "@/utils/interface"

export function useUser(): NavigationUser {
  const { account } = useAuth()

  if (!account) return visitor

  return {
    name: account.name,
    email: account.email,
    avatar: account.image ?? "",
    role: account.role,
  }
}
