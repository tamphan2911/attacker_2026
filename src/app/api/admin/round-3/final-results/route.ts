import { getCurrentDbUser, hasAdminRole } from "@/server/auth-helpers";
import { changeFinalPublication, publicationChange, readFinalPublicationStatus } from "@/server/final-results";

async function isAdmin() {
  const user = await getCurrentDbUser();
  return user && hasAdminRole(user.role);
}

export async function GET() {
  if (!await isAdmin()) return Response.json({ error: "Admin access required." }, { status: 403 });
  return Response.json(await readFinalPublicationStatus(), { headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request: Request) {
  if (!await isAdmin()) return Response.json({ error: "Admin access required." }, { status: 403 });
  if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json") {
    return Response.json({ error: "Expected JSON." }, { status: 415 });
  }
  const change = publicationChange.safeParse(await request.json().catch(() => null));
  if (!change.success) return Response.json({ error: "Invalid publication request." }, { status: 400 });
  if (!await changeFinalPublication(change.data)) {
    return Response.json({ error: "Refresh the standings and review all five placements." }, { status: 409 });
  }
  return Response.json({ ok: true });
}
