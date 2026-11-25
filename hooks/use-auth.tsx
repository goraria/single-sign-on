"use client"

import { createContext, useContext } from "react"
import type { AuthContextProps } from "@/utils/interface"

export const AuthContext = createContext<AuthContextProps>({
  account: null,
  sessionCreatedAt: null,
  loading: true,
  error: null,
  authenticated: false,
  refresh: async () => undefined,
  login: () => undefined,
  register: () => undefined,
  logout: async () => undefined,
})

export function useAuth() {
  return useContext(AuthContext)
}
