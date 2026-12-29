import Dashboard from "@/features/admin/default";
import { requireAdminPageSession } from "@/layouts/guard";

export const metadata = { title: "Default" };

export default async function Page() {
  await requireAdminPageSession({
    unauthenticated: "/auth/sign-in?return_to=%2Fadmin%2Fdefault",
    forbidden: "/dashboard",
  });
  return <Dashboard />;
}
