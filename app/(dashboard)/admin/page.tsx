import Dashboard from "@/features/admin";
import { requireAdminPageSession } from "@/layouts/guard";

export const metadata = { title: "Dashboard" };

export default async function Page() {
  await requireAdminPageSession({
    unauthenticated: "/auth/sign-in?return_to=%2Fadmin",
    forbidden: "/dashboard",
  });
  return <Dashboard />;
}
