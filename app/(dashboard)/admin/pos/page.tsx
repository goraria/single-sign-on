import { PointOfSale } from "@/features/admin/pos";
import { requireAdminPageSession } from "@/layouts/guard";

export const metadata = {
  title: "Point of Sale",
  description: "Browse products, manage held orders, and preview retail checkout with card, cash, and split payments.",
  robots: { index: false, follow: true },
};

export default async function Page() {
  await requireAdminPageSession({
    unauthenticated: "/auth/sign-in?return_to=%2Fadmin%2Fpos",
    forbidden: "/dashboard",
  });

  return <PointOfSale />;
}
