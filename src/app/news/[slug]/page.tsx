import type { Metadata } from "next";

import { NewsArticleRoute } from "@/components/news-article-page";
import { prisma } from "@/lib/db";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = process.env.DATABASE_URL
    ? await prisma.newsPost.findUnique({
        where: { slug },
        select: { titleEn: true, excerptEn: true },
      })
    : null;

  if (!post) {
    return {
      title: "News article",
    };
  }

  return {
    title: post.titleEn,
    description: post.excerptEn,
  };
}

export default async function Page({ params }: PageProps) {
  const { slug } = await params;
  return <NewsArticleRoute slug={slug} />;
}
