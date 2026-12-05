import { DashboardPlaceholder } from "@/features/dashboard/admin/placeholder";
import { requireAdminPageSession } from "@/layouts/guard";

export const metadata = { title: "Restaurant" };

export default async function Page() {
  await requireAdminPageSession({
    unauthenticated: "/auth/sign-in?redirect=%2Fadmin%2Frestaurant",
    forbidden: "/dashboard",
  });

  return <DashboardPlaceholder title={metadata.title} />;
}
