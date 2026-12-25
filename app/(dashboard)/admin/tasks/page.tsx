import AdminPage from "@/features/admin/tasks";
import { requireAdminPageSession } from "@/layouts/guard";

export const metadata = { title: "Tasks", robots: { index: false, follow: true } };

export default async function Page() {
  await requireAdminPageSession();
  return <AdminPage />;
}
