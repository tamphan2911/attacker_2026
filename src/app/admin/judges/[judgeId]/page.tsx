import { AdminJudgeEditor } from "@/components/admin-judges-manager";
import { AdminShell } from "@/components/admin-page";

export default async function AdminJudgeEditorRoute({
  params,
}: {
  params: Promise<{ judgeId: string }>;
}) {
  const { judgeId } = await params;

  return (
    <AdminShell section="judges">
      <AdminJudgeEditor key={judgeId} judgeId={judgeId} />
    </AdminShell>
  );
}
