import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = {
  ...pageMetadata({
    title: "Join your company on ShareDrive",
    description:
      "Got a ShareDrive for Business invite? Enter your company code in the ShareDrive app to ride on your company's account.",
    path: "/business/join",
  }),
  title: { absolute: "Join your company on ShareDrive | ShareDrive" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
