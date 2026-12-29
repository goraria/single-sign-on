import { RoleManagement } from "@/features/admin/roles";
import { roles } from "@/components/admin/roles/roles-table/data";
import { requireAdminPageSession } from "@/layouts/guard";

export const metadata = { title: "Roles" };

export default async function Page() {
  await requireAdminPageSession({
    unauthenticated: "/auth/sign-in?return_to=%2Fadmin%2Froles",
    forbidden: "/dashboard",
  });
  return <RoleManagement roles={roles} />;
}
