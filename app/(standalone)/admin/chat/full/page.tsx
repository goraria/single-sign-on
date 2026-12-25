import AdminPage from "@/features/admin/chat/full";
import { requireAdminPageSession } from "@/layouts/guard";

export const metadata = { title: "Chat", robots: { index: false, follow: true } };

export default async function Page() {
  await requireAdminPageSession();
  return <AdminPage />;
}
