import type { Metadata } from "next";
import { InviteClient } from "./invite-client";

export const metadata: Metadata = {
  title: "You're invited to ShareDrive",
  description:
    "A friend invited you to ShareDrive. Sign up with their referral code and share rides across Lagos.",
  robots: {
    index: false,
    follow: false,
  },
  openGraph: {
    title: "You're invited to ShareDrive",
    description:
      "A friend invited you to ShareDrive. Sign up with their referral code and share rides across Lagos.",
  },
};

export default function InvitePage() {
  return <InviteClient />;
}
