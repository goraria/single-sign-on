import AdminPage from "@/features/admin/profile";
import { requireAdminPageSession } from "@/layouts/guard";

export const metadata = { title: "Profile", robots: { index: false, follow: true } };

export default async function Page() {
  await requireAdminPageSession();
  return <AdminPage />;
}
