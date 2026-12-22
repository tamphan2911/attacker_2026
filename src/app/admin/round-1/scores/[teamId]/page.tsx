import type { Metadata } from "next";

import { AdminRound1TeamResultDetail } from "@/components/admin-round1-manager";
import { AdminShell } from "@/components/admin-page";

export const metadata: Metadata = { title: "Admin Round 1 Scores - Team detail" };

export default async function AdminRound1ScoreDetailRoute({
  params,
}: {
  params: Promise<{ teamId: string }>;
}) {
  const { teamId } = await params;

  return (
    <AdminShell section="round1">
      <AdminRound1TeamResultDetail teamId={teamId} />
    </AdminShell>
  );
}
