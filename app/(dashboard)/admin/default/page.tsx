import Dashboard from "@/features/dashboard/admin/default";
import { requireAdminPageSession } from "@/layouts/guard";

export const metadata = { title: "Default" };

export default async function Page() {
  await requireAdminPageSession({
    unauthenticated: "/auth/sign-in?redirect=%2Fadmin%2Fdefault",
    forbidden: "/dashboard",
  });
  return <Dashboard />;
}
