"use client";

import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  BookOpen,
  FileText,
  HelpCircle,
  Info,
  Layout,
  MessageSquareQuote,
  PanelBottom,
  Plus,
  Save,
} from "lucide-react";
import {
  Button,
  Card,
  ErrorState,
  Field,
  FormCard,
  LinkButton,
  PageHeader,
  PageSkeleton,
  SectionCard,
  Tabs,
  TextArea,
  TextInput,
  Toggle,
  formatDate,
  toast,
  useUrlState,
} from "@/components/admin/kit";

interface Row {
  id: string;
  [key: string]: unknown;
}

function useResource(key: string) {
  return useQuery<Row[]>({
    queryKey: ["admin-resource", key, "hub"],
    queryFn: async () => {
      const res = await fetch(`/api/admin/resources/${key}`);
      const json = await res.json();
      if (!json.success) throw new Error(json.error?.message || "Failed to load");
      return json.data;
    },
  });
}

function HubCard({
  title,
  description,
  value,
  href,
  manageHref,
  createHref,
  icon: Icon,
}: {
  title: string;
  description: string;
  value: string | number;
  href: string;
  manageHref: string;
  createHref?: string;
  icon: typeof FileText;
}) {
  return (
    <Card className="gn-lift flex flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        <span className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-[var(--gn-mint)] text-[var(--gn-primary)]">
          <Icon className="h-4.5 w-4.5" />
        </span>
        <span className="text-[22px] font-bold leading-none tabular-nums text-[var(--gn-text)]">{value}</span>
      </div>
      <div className="min-w-0 flex-1">
        <Link href={href} className="text-[13.5px] font-semibold text-[var(--gn-text)] hover:underline">{title}</Link>
        <p className="mt-0.5 text-[10.5px] leading-4 text-[var(--gn-text-muted)]">{description}</p>
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <LinkButton href={manageHref} variant="secondary" size="sm">Manage <ArrowRight className="h-3 w-3" /></LinkButton>
        {createHref ? <LinkButton href={createHref} size="sm"><Plus className="h-3 w-3" /> New</LinkButton> : null}
      </div>
    </Card>
  );
}

function ContentHubInner() {
  const { get } = useUrlState();
  const tab = get("tab", "BLOG");
  const blog = useResource("content");
  const blogCategories = useResource("blog-categories");
  const faqs = useResource("faqs");
  const testimonials = useResource("testimonials");
  const pages = useResource("static-pages");

  const aboutPage = useMemo(
    () => (pages.data || []).find((page) => String(page.slug) === "about"),
    [pages.data]
  );

  const tabs = [
    { value: "BLOG", label: "Blog" },
    { value: "PAGES", label: "Pages" },
    { value: "FAQS", label: "FAQs" },
    { value: "ABOUT", label: "About" },
    { value: "TESTIMONIALS", label: "Testimonials" },
    { value: "FOOTER", label: "Footer" },
  ];

  const error = [blog, blogCategories, faqs, testimonials, pages].find((query) => query.isError);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Content"
        description="Blog, pages, FAQs, testimonials and storefront copy."
        actions={<LinkButton href="/admin/content/blog/new"><Plus className="h-3.5 w-3.5" /> New blog post</LinkButton>}
      />
      <Tabs tabs={tabs} fallback="BLOG" />

      {error ? (
        <ErrorState title="Couldn't load content" description={error.error instanceof Error ? error.error.message : undefined} onRetry={() => error.refetch()} />
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {tab === "BLOG" ? (
            <>
              <HubCard title="Blog posts" description="Gardening guides and seasonal stories." value={blog.data?.length ?? "…"} href="/admin/content/blog" manageHref="/admin/content/blog" createHref="/admin/content/blog/new" icon={BookOpen} />
              <HubCard title="Blog categories" description="Topics used to group posts." value={blogCategories.data?.length ?? "…"} href="/admin/content/blog/categories" manageHref="/admin/content/blog/categories" createHref="/admin/content/blog/categories/new" icon={Layout} />
              <HubCard title="Draft posts" description="Posts not published yet." value={(blog.data || []).filter((post) => post.status !== "PUBLISHED").length} href="/admin/content/blog?tab=DRAFT" manageHref="/admin/content/blog" icon={FileText} />
            </>
          ) : null}
          {tab === "PAGES" ? (
            <>
              <HubCard title="All pages" description="Static and legal pages." value={pages.data?.length ?? "…"} href="/admin/content/pages" manageHref="/admin/content/pages" createHref="/admin/content/pages/new" icon={FileText} />
              {(pages.data || []).slice(0, 6).map((page) => (
                <HubCard
                  key={page.id}
                  title={String(page.title)}
                  description={`/${String(page.slug)} · ${String(page.status)} · ${formatDate(String(page.updated_at))}`}
                  value={String(page.status) === "PUBLISHED" ? "Live" : "Draft"}
                  href={`/admin/content/pages/${page.id}/edit`}
                  manageHref={`/admin/content/pages/${page.id}/edit`}
                  icon={FileText}
                />
              ))}
            </>
          ) : null}
          {tab === "FAQS" ? (
            <HubCard title="FAQs" description="Questions shown on the help pages." value={faqs.data?.length ?? "…"} href="/admin/content/faqs" manageHref="/admin/content/faqs" createHref="/admin/content/faqs/new" icon={HelpCircle} />
          ) : null}
          {tab === "ABOUT" ? (
            <HubCard
              title="About page"
              description={aboutPage ? `Last updated ${formatDate(String(aboutPage.updated_at))}` : "Create the About page to edit it here."}
              value={aboutPage ? String(aboutPage.status) : "Missing"}
              href={aboutPage ? `/admin/content/pages/${aboutPage.id}/edit` : "/admin/content/pages/new"}
              manageHref={aboutPage ? `/admin/content/pages/${aboutPage.id}/edit` : "/admin/content/pages/new"}
              icon={Info}
            />
          ) : null}
          {tab === "TESTIMONIALS" ? (
            <HubCard title="Testimonials" description="Customer quotes on the storefront." value={testimonials.data?.length ?? "…"} href="/admin/content/testimonials" manageHref="/admin/content/testimonials" createHref="/admin/content/testimonials/new" icon={MessageSquareQuote} />
          ) : null}
          {tab === "FOOTER" ? (
            <HubCard title="Footer" description="Tagline, contact details and social links." value="Edit" href="/admin/content/footer" manageHref="/admin/content/footer" icon={PanelBottom} />
          ) : null}
        </div>
      )}
    </div>
  );
}

export function ContentHubPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ContentHubInner />
    </Suspense>
  );
}

/* -------------------------------------------------------------------------- */
/* Footer editor                                                              */
/* -------------------------------------------------------------------------- */

interface StoreSettings {
  id: string;
  settings?: Record<string, unknown>;
}

export function FooterEditorPage() {
  const qc = useQueryClient();
  const { data, isLoading, isError, error, refetch } = useQuery<StoreSettings | null>({
    queryKey: ["admin-store-settings"],
    queryFn: async () => {
      const res = await fetch("/api/admin/settings");
      const json = await res.json();
      if (!json.success) throw new Error(json.error?.message || "Failed to load settings");
      return json.data;
    },
  });

  const stored = useMemo(() => {
    const raw = (data?.settings?.footer ?? {}) as Record<string, unknown>;
    return {
      tagline: String(raw.tagline ?? "Bring living green into every corner."),
      address: String(raw.address ?? ""),
      email: String(raw.email ?? ""),
      phone: String(raw.phone ?? ""),
      instagram: String(raw.instagram ?? ""),
      facebook: String(raw.facebook ?? ""),
      copyright: String(raw.copyright ?? "© GreenNest"),
      show_newsletter: raw.show_newsletter === undefined ? true : Boolean(raw.show_newsletter),
    };
  }, [data]);

  const [form, setForm] = useState<typeof stored | null>(null);
  const value = form ?? stored;

  const save = useMutation({
    mutationFn: async () => {
      if (!data?.id) throw new Error("Store settings are not initialised yet");
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: data.id, values: { settings: { ...(data.settings ?? {}), footer: value } } }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error?.message || "Could not save the footer");
      return json.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-store-settings"] });
      toast("Footer saved");
      setForm(null);
    },
    onError: (err: Error) => toast(err.message, "error"),
  });

  if (isLoading) return <PageSkeleton rows={2} />;
  if (isError) return <ErrorState title="Couldn't load store settings" description={error instanceof Error ? error.message : undefined} onRetry={() => refetch()} />;

  return (
    <div className="space-y-4">
      <PageHeader
        backHref="/admin/content"
        backLabel="Back to content"
        breadcrumbs={[{ label: "Content", href: "/admin/content" }, { label: "Footer" }]}
        title="Footer"
        description="The copy and links shown at the bottom of every storefront page."
      />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        <FormCard title="Footer content">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Tagline" className="sm:col-span-2"><TextArea rows={2} value={value.tagline} onChange={(event) => setForm({ ...value, tagline: event.target.value })} /></Field>
            <Field label="Address" className="sm:col-span-2"><TextInput value={value.address} onChange={(event) => setForm({ ...value, address: event.target.value })} /></Field>
            <Field label="Email"><TextInput type="email" value={value.email} onChange={(event) => setForm({ ...value, email: event.target.value })} /></Field>
            <Field label="Phone"><TextInput value={value.phone} onChange={(event) => setForm({ ...value, phone: event.target.value })} /></Field>
            <Field label="Instagram URL"><TextInput value={value.instagram} onChange={(event) => setForm({ ...value, instagram: event.target.value })} /></Field>
            <Field label="Facebook URL"><TextInput value={value.facebook} onChange={(event) => setForm({ ...value, facebook: event.target.value })} /></Field>
            <Field label="Copyright" className="sm:col-span-2"><TextInput value={value.copyright} onChange={(event) => setForm({ ...value, copyright: event.target.value })} /></Field>
          </div>
          <Toggle checked={value.show_newsletter} onChange={(checked) => setForm({ ...value, show_newsletter: checked })} label="Show newsletter signup" />
        </FormCard>
        <div className="space-y-4 xl:sticky xl:top-4 xl:self-start">
          <SectionCard title="Preview">
            <div className="rounded-[10px] bg-[#0c2e1f] p-3 text-white">
              <p className="text-[10px] font-bold">GreenNest</p>
              <p className="mt-0.5 text-[7.5px] text-white/70">{value.tagline}</p>
              <div className="mt-2 grid grid-cols-2 gap-1 text-[6.5px] text-white/60">
                <span>Shop</span><span>Contact</span><span>Plant care</span><span>{value.phone || "Phone"}</span>
              </div>
              <p className="mt-2 border-t border-white/10 pt-1 text-[6px] text-white/40">{value.copyright}</p>
            </div>
          </SectionCard>
          <Button className="w-full" onClick={() => save.mutate()} loading={save.isPending}>
            <Save className="h-3.5 w-3.5" /> Save footer
          </Button>
        </div>
      </div>
    </div>
  );
}
