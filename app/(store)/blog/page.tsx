import Link from "next/link";
import { supabaseAdmin } from "@/lib/supabase";
import { Container } from "@/components/ui/container";

export const instant = false;

export default async function BlogListPage() {
  const { data: posts } = await supabaseAdmin
    .from("blog_posts")
    .select("*, category:blog_categories(name)")
    .eq("status", "PUBLISHED")
    .order("published_at", { ascending: false });

  return (
    <Container className="py-20 lg:py-28">
      <h1 className="text-3xl font-bold text-[var(--gn-primary)]">Gardening Tips & Guides</h1>
      <p className="mt-1 text-sm text-[var(--gn-text-muted)]">
        Practical advice on indoor plant care, watering, propagation, and terrace grow bags.
      </p>

      <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
        {(posts || []).map((post) => (
          <Link
            key={post.id}
            href={`/blog/${post.slug}`}
            className="rounded-2xl border border-[var(--gn-border)] bg-[var(--gn-surface)] p-6 transition hover:shadow-md"
          >
            <span className="text-xs font-semibold text-[var(--gn-accent)]">{post.category?.name}</span>
            <h2 className="mt-2 text-lg font-bold text-[var(--gn-primary)]">{post.title}</h2>
            <p className="mt-2 line-clamp-3 text-sm text-[var(--gn-text-muted)]">{post.excerpt}</p>
          </Link>
        ))}
      </div>
    </Container>
  );
}
