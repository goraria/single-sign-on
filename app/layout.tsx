import { Inter, JetBrains_Mono } from "next/font/google";
import type { Metadata } from "next";

import "@/styles/globals.css";
import { ApplicationLayout } from "@gorth-com/primitive/layouts/application";

import { appGlobal } from "@/utils/constant";
import { AuthProvider } from "@/providers/auth";
import { ProgressProvider } from "@/hooks/use-progress";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });

const mono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
});

export const metadata: Metadata = {
  title: {
    default: "Single Sign On | Gorth",
    template: "%s | Single Sign On | Gorth",
  },
  description: appGlobal.description,
  icons: {
    icon: "/favicon.ico",
  },
};
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ApplicationLayout
      className={`antialiased ${mono.variable} ${inter.variable}`} // font-sans
    >
      <ProgressProvider>
        <AuthProvider>{children}</AuthProvider>
      </ProgressProvider>
    </ApplicationLayout>
  );
}
