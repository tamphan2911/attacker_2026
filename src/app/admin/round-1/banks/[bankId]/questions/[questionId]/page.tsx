import type { Metadata } from "next";

import { AdminRound1QuestionEditor } from "@/components/admin-round1-manager";
import { AdminShell } from "@/components/admin-page";

export const metadata: Metadata = { title: "Admin Round 1 - Question editor" };

export default async function AdminRound1QuestionRoute({
  params,
}: {
  params: Promise<{ bankId: string; questionId: string }>;
}) {
  const { bankId, questionId } = await params;

  return (
    <AdminShell section="round1">
      <AdminRound1QuestionEditor bankId={bankId} questionId={questionId} />
    </AdminShell>
  );
}
