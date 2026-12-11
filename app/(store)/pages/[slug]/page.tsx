import { supabaseAdmin } from "@/lib/supabase";
import { Container } from "@/components/ui/container";
import { getPolicy, type Policy } from "@/lib/policies";

export const instant = false;

const DEFAULT_TITLES: Record<string, string> = {
  "privacy-policy": "Privacy Policy",
  terms: "Terms and Conditions",
  "shipping-policy": "Shipping Policy",
  "return-policy": "Return and Refund Policy",
  "cancellation-policy": "Cancellation Policy",
  "cookie-policy": "Cookie Policy",
};

export default async function StaticPolicyPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { data: page } = await supabaseAdmin
    .from("static_pages")
    .select("*")
    .eq("slug", slug)
    .single();

  const policy = getPolicy(slug);
  const title = page?.title || policy?.title || DEFAULT_TITLES[slug] || "GreenNest Policy";

  return (
    <Container className="py-20 lg:py-28">
      <div className="mx-auto max-w-3xl">
        <h1 className="text-3xl font-bold text-[var(--gn-primary)]">{title}</h1>
        <div className="mt-10 space-y-4 text-sm leading-relaxed text-[var(--gn-text-muted)]">
        {page?.content ? (
          <div dangerouslySetInnerHTML={{ __html: page.content }} />
        ) : policy ? (
          <PolicyArticle policy={policy} />
        ) : (
          <p>
            GreenNest Botanicals is committed to transparent, customer-first policies for live plants, grow bags, and gardening accessories. Contact care@greennest.in for any questions.
          </p>
        )}
        </div>
      </div>
    </Container>
  );
}

function PolicyArticle({ policy }: { policy: Policy }) {
  return (
    <article>
      <p className="text-xs font-medium uppercase tracking-wider text-[var(--gn-accent)]">
        Last updated: {policy.lastUpdated}
      </p>
      {policy.sections.map((section) => (
        <section
          key={section.heading}
          className={section.level === 3 ? "mt-6" : "mt-8"}
        >
          {section.level === 3 ? (
            <h3 className="text-sm font-semibold text-[var(--gn-text)]">
              {section.heading}
            </h3>
          ) : (
            <h2 className="text-lg font-semibold text-[var(--gn-primary)]">
              {section.heading}
            </h2>
          )}
          <div className="mt-3 space-y-3">
            {section.blocks.map((block, index) => {
              if (block.kind === "paragraph") {
                return <p key={index}>{block.text}</p>;
              }
              const items = block.items.map((item) => <li key={item}>{item}</li>);
              return block.kind === "steps" ? (
                <ol key={index} className="list-decimal space-y-1.5 pl-5 marker:text-[var(--gn-accent)]">
                  {items}
                </ol>
              ) : (
                <ul key={index} className="list-disc space-y-1.5 pl-5 marker:text-[var(--gn-accent)]">
                  {items}
                </ul>
              );
            })}
          </div>
        </section>
      ))}
    </article>
  );
}
