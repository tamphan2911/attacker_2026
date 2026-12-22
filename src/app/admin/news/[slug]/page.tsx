import type { Metadata } from "next";

import { AdminNewsEditor } from "@/components/admin-news-manager";
import { AdminShell } from "@/components/admin-page";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return [{ slug: "new" }];
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;

  return {
    title: slug === "new" ? "Admin News - New Article" : "Admin News - Article",
  };
}

export default async function AdminNewsEditorRoute({ params }: PageProps) {
  const { slug } = await params;

  return (
    <AdminShell section="news">
      <AdminNewsEditor slug={slug} />
    </AdminShell>
  );
}
