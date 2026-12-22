import { AdminShell } from "@/components/admin-page";
import { AdminSponsorEditor } from "@/components/admin-sponsors-manager";

export default async function AdminSponsorEditorRoute({
  params,
}: {
  params: Promise<{ sponsorIndex: string }>;
}) {
  const { sponsorIndex } = await params;
  const parsedIndex = Number.parseInt(sponsorIndex, 10);

  return (
    <AdminShell section="content">
      <AdminSponsorEditor
        key={sponsorIndex}
        sponsorIndex={Number.isFinite(parsedIndex) ? parsedIndex : -1}
      />
    </AdminShell>
  );
}
