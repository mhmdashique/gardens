import { supabaseAdmin } from "@/lib/supabase";
import { Container } from "@/components/ui/container";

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

  const title = page?.title || DEFAULT_TITLES[slug] || "GreenNest Policy";

  return (
    <Container className="py-20 lg:py-28">
      <div className="mx-auto max-w-3xl">
        <h1 className="text-3xl font-bold text-[var(--gn-primary)]">{title}</h1>
        <div className="mt-10 space-y-4 text-sm leading-relaxed text-[var(--gn-text-muted)]">
        {page?.content ? (
          <div dangerouslySetInnerHTML={{ __html: page.content }} />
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
