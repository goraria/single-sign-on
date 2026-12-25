import AdminPage from "@/features/admin/invoice";
import { requireAdminPageSession } from "@/layouts/guard";

export const metadata = { title: "Invoice", robots: { index: false, follow: true } };

export default async function Page() {
  await requireAdminPageSession();
  return <AdminPage />;
}
