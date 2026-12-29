import { HotelPage } from "@/features/admin/hotel";
import { requireAdminPageSession } from "@/layouts/guard";

export const metadata = { title: "Hotel" };

export default async function Page() {
  await requireAdminPageSession({
    unauthenticated: "/auth/sign-in?return_to=%2Fadmin%2Fhotel",
    forbidden: "/dashboard",
  });

  return <HotelPage />;
}
