import AdminPage from "@/features/admin/kanban";
import { requireAdminPageSession } from "@/layouts/guard";

export const metadata = { title: "Kanban", robots: { index: false, follow: true } };

export default async function Page() {
  await requireAdminPageSession();
  return <AdminPage />;
}
