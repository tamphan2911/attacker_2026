import { AdminShell } from "@/components/admin-page";
import { AdminUserProfileView } from "@/components/admin-user-profile-view";

export default async function AdminUserProfileRoute({
  params,
}: {
  params: Promise<{ userId: string }>;
}) {
  const { userId } = await params;

  return (
    <AdminShell section="users">
      <AdminUserProfileView userId={userId} />
    </AdminShell>
  );
}
