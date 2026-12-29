import HrDashboard from "@/features/admin/hr";
import { requireAdminPageSession } from "@/layouts/guard";

export const metadata = {
  title: "HR Dashboard",
  robots: { index: false, follow: true },
};

export default async function Page() {
  await requireAdminPageSession({
    unauthenticated: "/auth/sign-in?return_to=%2Fadmin%2Fhr",
    forbidden: "/dashboard",
  });
  return <HrDashboard />;
}
