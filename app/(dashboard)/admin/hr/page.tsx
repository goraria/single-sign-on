import HrDashboard from "@/features/dashboard/admin/hr";
import { requireAdminPageSession } from "@/layouts/guard";

export const metadata = {
  title: "HR Dashboard",
  robots: { index: false, follow: true },
};

export default async function Page() {
  await requireAdminPageSession({
    unauthenticated: "/auth/sign-in?redirect=%2Fadmin%2Fhr",
    forbidden: "/dashboard",
  });
  return <HrDashboard />;
}
