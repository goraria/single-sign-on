import { RoleManagement } from "@/features/admin/role/management";
import { roles } from "@/features/admin/role/_components/roles-table/data";
import { requireAdminPageSession } from "@/layouts/guard";

export const metadata = { title: "Roles" };

export default async function Page() {
  await requireAdminPageSession({
    unauthenticated: "/auth/sign-in?redirect=%2Fadmin%2Froles",
    forbidden: "/dashboard",
  });
  return <RoleManagement roles={roles} />;
}
