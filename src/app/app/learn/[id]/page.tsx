import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { KNOWLEDGE, getKnowledge } from "@/content/knowledge";
import { KnowledgeReader } from "@/features/knowledge/KnowledgeReader";

/** Statically rendered: the library is content, so it should not cost a render. */
export function generateStaticParams() {
  return KNOWLEDGE.map((k) => ({ id: k.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const item = getKnowledge(id);
  return {
    title: item?.title ?? "Not found",
    description: item?.takeaway,
    robots: { index: false, follow: false },
  };
}

export default async function KnowledgePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const item = getKnowledge(id);
  if (!item) notFound();
  return <KnowledgeReader item={item} />;
}
