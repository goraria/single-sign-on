import { Roles } from "./roles"
import { roles } from "./roles-table/data"

export function RolesPage({ role }: { role?: "user" | "vice" }) {
  const visibleRoles = role
    ? roles.filter((item) => item.role.toLowerCase() === role)
    : roles

  return <Roles roles={visibleRoles} readOnly={Boolean(role)} />
}
