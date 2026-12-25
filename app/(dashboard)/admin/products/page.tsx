import AdminPage from "@/features/admin/products";
import { requireAdminPageSession } from "@/layouts/guard";

export const metadata = { title: "Products", robots: { index: false, follow: true } };

export default async function Page() {
  await requireAdminPageSession();
  return <AdminPage />;
}
