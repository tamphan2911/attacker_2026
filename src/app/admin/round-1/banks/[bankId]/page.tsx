import type { Metadata } from "next";

import { AdminRound1BankDetail } from "@/components/admin-round1-manager";
import { AdminShell } from "@/components/admin-page";

export const metadata: Metadata = { title: "Admin Round 1 - Test bank" };

export default async function AdminRound1BankRoute({
  params,
}: {
  params: Promise<{ bankId: string }>;
}) {
  const { bankId } = await params;

  return (
    <AdminShell section="round1">
      <AdminRound1BankDetail bankId={bankId} />
    </AdminShell>
  );
}
