import { DashboardPlaceholder } from "@/features/dashboard/admin/placeholder";
import { requireAdminPageSession } from "@/layouts/guard";

export const metadata = { title: "Hotel" };

export default async function Page() {
  await requireAdminPageSession({
    unauthenticated: "/auth/sign-in?redirect=%2Fadmin%2Fhotel",
    forbidden: "/dashboard",
  });

  return <DashboardPlaceholder title={metadata.title} />;
}
