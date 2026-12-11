import Link from "next/link";
import Image from "next/image";
import { ArrowRight, BookOpen, Headphones, Leaf } from "lucide-react";
import { supabaseAdmin } from "@/lib/supabase";
import { Container } from "@/components/ui/container";

export const instant = false;

const TIP_IMAGES = [
  "/palm.jpg",
  "/chinese evergreen.png",
  "/calathea plant.jpg",
  "/red calathea.jpg",
];

export default async function BlogListPage() {
  const { data: posts } = await supabaseAdmin
    .from("blog_posts")
    .select("*, category:blog_categories(name)")
    .eq("status", "PUBLISHED")
    .order("published_at", { ascending: false });

  return (
    <>
      <section className="relative isolate overflow-hidden">
        <div className="absolute inset-0">
          <Image
            src="/Background image.jpg"
            alt=""
            fill
            preload
            sizes="100vw"
            className="object-cover object-[center_34%]"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0c2e1f]/85 via-[#0c2e1f]/55 to-[#0c2e1f]/15" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0c2e1f]/35 to-transparent" />
        </div>
        <Container className="relative flex min-h-[230px] items-center py-14 sm:min-h-[270px] lg:min-h-[300px] lg:py-16">
          <div className="max-w-2xl text-white">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-100">
              Grow with confidence
            </p>
            <h1 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">Plant Care Tips</h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-white/80 sm:text-base">
              Simple tips for happy and healthy plants.
            </p>
          </div>
        </Container>
      </section>

      <Container className="py-10 lg:py-16">
        <div className="grid grid-cols-1 gap-8 xl:grid-cols-[minmax(0,1fr)_260px]">
          <section>
            <div className="mb-6">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--gn-accent)]">
                GreenNest Journal
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-[var(--gn-primary)] sm:text-3xl">
                Fresh ideas for thriving plants.
              </h2>
            </div>

            {posts?.length ? (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 2xl:grid-cols-4">
                {posts.map((post, index) => (
                  <Link
                    key={post.id}
                    href={`/blog/${post.slug}`}
                    className="group flex h-full flex-col overflow-hidden rounded-[24px] border border-[var(--gn-border)] bg-[var(--gn-surface)] shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
                  >
                    <div className="relative aspect-[4/3] overflow-hidden bg-[var(--gn-surface-sage)]">
                      <Image
                        src={TIP_IMAGES[index % TIP_IMAGES.length]}
                        alt=""
                        fill
                        sizes="(min-width: 1536px) 220px, (min-width: 640px) 45vw, 90vw"
                        className="object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <span className="absolute bottom-3 left-3 rounded-full bg-white/95 px-3 py-1 text-[11px] font-semibold text-[var(--gn-primary)] shadow-sm">
                        {post.category?.name || "Plant Care"}
                      </span>
                    </div>
                    <div className="flex flex-1 flex-col p-5">
                      <h3 className="line-clamp-2 text-base font-bold leading-6 text-[var(--gn-primary)]">
                        {post.title}
                      </h3>
                      <p className="mt-2 line-clamp-3 text-sm leading-6 text-[var(--gn-text-muted)]">
                        {post.excerpt}
                      </p>
                      <span className="mt-auto inline-flex items-center gap-1.5 pt-5 text-xs font-semibold text-[var(--gn-accent)]">
                        Read More <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="rounded-[24px] border border-[var(--gn-border)] bg-[var(--gn-surface)] p-8 text-center">
                <BookOpen className="mx-auto h-8 w-8 text-[var(--gn-accent)]" />
                <h3 className="mt-3 font-semibold text-[var(--gn-primary)]">New care guides are on the way.</h3>
                <p className="mt-1 text-sm text-[var(--gn-text-muted)]">
                  Check back soon for practical plant care advice.
                </p>
              </div>
            )}
          </section>

          <aside className="h-fit rounded-[26px] border border-[var(--gn-border)] bg-[var(--gn-surface-sage)] p-6 text-center sm:p-7">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-[var(--gn-primary)] shadow-sm">
              <Leaf className="h-6 w-6" />
            </span>
            <h2 className="mt-4 text-lg font-bold text-[var(--gn-primary)]">Need More Tips?</h2>
            <p className="mt-2 text-sm leading-6 text-[var(--gn-text-muted)]">
              Get personal help choosing and caring for the right plants.
            </p>
            <Link
              href="/support"
              className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[var(--gn-primary)] px-5 py-3 text-sm font-semibold text-white transition hover:opacity-95"
            >
              Ask Our Team <Headphones className="h-4 w-4" />
            </Link>
          </aside>
        </div>
      </Container>
    </>
  );
}
