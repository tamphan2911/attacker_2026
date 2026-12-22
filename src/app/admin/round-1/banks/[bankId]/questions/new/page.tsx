import type { Metadata } from "next";

import { AdminRound1QuestionCreator } from "@/components/admin-round1-manager";
import { AdminShell } from "@/components/admin-page";

export const metadata: Metadata = { title: "Admin Round 1 - New question" };

export default async function AdminRound1NewQuestionRoute({
  params,
}: {
  params: Promise<{ bankId: string }>;
}) {
  const { bankId } = await params;

  return (
    <AdminShell section="round1">
      <AdminRound1QuestionCreator bankId={bankId} />
    </AdminShell>
  );
}
