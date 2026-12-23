import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { absolute: "Business sign in | ShareDrive" },
  description: "Manage your ShareDrive for Business account.",
  alternates: { canonical: "/business/login" },
  robots: { index: false, follow: false },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
