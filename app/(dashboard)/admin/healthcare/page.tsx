import { HealthcarePage } from "@/features/admin/healthcare";
import { requireAdminPageSession } from "@/layouts/guard";

export const metadata = { title: "Healthcare" };

export default async function Page() {
  await requireAdminPageSession({
    unauthenticated: "/auth/sign-in?redirect=%2Fadmin%2Fhealthcare",
    forbidden: "/dashboard",
  });

  return <HealthcarePage />;
}
