import CryptoDashboard from "@/features/admin/crypto";
import { requireAdminPageSession } from "@/layouts/guard";

export const metadata = {
  title: "Crypto Dashboard",
  robots: { index: false, follow: true },
};

export default async function Page() {
  await requireAdminPageSession({
    unauthenticated: "/auth/sign-in?return_to=%2Fadmin%2Fcrypto",
    forbidden: "/dashboard",
  });
  return <CryptoDashboard />;
}
