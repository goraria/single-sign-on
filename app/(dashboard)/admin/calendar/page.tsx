import AdminPage from "@/features/admin/calendar";
import { requireAdminPageSession } from "@/layouts/guard";

export const metadata = { title: "Calendar", robots: { index: false, follow: true } };

export default async function Page() {
  await requireAdminPageSession();
  return <AdminPage />;
}
