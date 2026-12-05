import Dashboard from "@/features/dashboard/admin/overview";
import { requireAdminPageSession } from "@/layouts/guard";

export const metadata = { title: "Dashboard" };

export default async function Page() {
  await requireAdminPageSession({
    unauthenticated: "/auth/sign-in?redirect=%2Fadmin",
    forbidden: "/dashboard",
  });
  return <Dashboard />;
}
