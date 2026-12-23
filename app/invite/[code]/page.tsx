import { redirect } from "next/navigation";

// /invite/SD123456 is accepted as a shorter alias for /invite?code=SD123456.
export default async function InviteCodePage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  redirect(`/invite?code=${encodeURIComponent(code)}`);
}
