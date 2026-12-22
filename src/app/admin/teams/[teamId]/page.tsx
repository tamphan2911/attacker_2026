import { AdminTeamEditor } from "@/components/admin-record-editor";
import { AdminShell } from "@/components/admin-page";

export default async function AdminTeamRecordRoute({
  params,
}: {
  params: Promise<{ teamId: string }>;
}) {
  const { teamId } = await params;

  return (
    <AdminShell section="teams">
      <AdminTeamEditor teamId={teamId} />
    </AdminShell>
  );
}
