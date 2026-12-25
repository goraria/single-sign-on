import AdminPage from "@/features/admin/mail";
import { requireAdminPageSession } from "@/layouts/guard";

export const metadata = { title: "Email", robots: { index: false, follow: true } };

export default async function Page() {
  await requireAdminPageSession();
  return <AdminPage />;
}
