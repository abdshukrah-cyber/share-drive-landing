import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { absolute: "Business dashboard | ShareDrive" },
  description: "Manage your ShareDrive for Business account.",
  alternates: { canonical: "/business/dashboard" },
  robots: { index: false, follow: false },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
