import { notFound } from "next/navigation";
import Link from "next/link";
import { supabaseAdmin } from "@/lib/supabase";
import { Container } from "@/components/ui/container";

export const instant = false;

export default async function BlogDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { data: post } = await supabaseAdmin
    .from("blog_posts")
    .select("*, category:blog_categories(name)")
    .eq("slug", slug)
    .eq("status", "PUBLISHED")
    .single();

  if (!post) notFound();

  return (
    <Container className="py-20 lg:py-28">
      <article className="mx-auto max-w-3xl">
      <Link href="/blog" className="text-xs font-semibold text-[var(--gn-accent)] hover:underline">
        ← Back to Blog
      </Link>
      <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-[var(--gn-text-muted)]">
        {post.category?.name}
      </p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight text-[var(--gn-primary)] sm:text-4xl">
        {post.title}
      </h1>
      <div
        className="prose mt-10 max-w-none text-[var(--gn-text)] leading-relaxed"
        dangerouslySetInnerHTML={{ __html: post.content }}
      />
      </article>
    </Container>
  );
}
