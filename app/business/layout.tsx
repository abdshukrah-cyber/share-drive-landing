import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";

const base = pageMetadata({
  title: "ShareDrive for Business",
  description:
    "Company rides, one bill. Give your staff shared rides across Lagos and choose what you pay: the full fare, a percentage or a fixed amount, from one prepaid company wallet.",
  path: "/business",
});

// Nested /business/* layouts set absolute titles; the root "%s | ShareDrive" template doesn't reach them.
export const metadata: Metadata = {
  ...base,
  title: { absolute: "ShareDrive for Business | ShareDrive" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
