import CryptoDashboard from "@/features/dashboard/admin/crypto";
import { requireAdminPageSession } from "@/layouts/guard";

export const metadata = {
  title: "Crypto Dashboard",
  robots: { index: false, follow: true },
};

export default async function Page() {
  await requireAdminPageSession({
    unauthenticated: "/auth/sign-in?redirect=%2Fadmin%2Fcrypto",
    forbidden: "/dashboard",
  });
  return <CryptoDashboard />;
}
