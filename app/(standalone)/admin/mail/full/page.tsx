import AdminPage from "@/features/admin/mail/full";
import { requireAdminPageSession } from "@/layouts/guard";

export const metadata = { title: "Mail", robots: { index: false, follow: true } };

export default async function Page() {
  await requireAdminPageSession();
  return <AdminPage />;
}
