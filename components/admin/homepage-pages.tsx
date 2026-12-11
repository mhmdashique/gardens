"use client";

import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  GripVertical,
  Image as ImageIcon,
  LayoutTemplate,
  Megaphone,
  Pencil,
  RefreshCw,
  Save,
} from "lucide-react";
import {
  Button,
  ErrorState,
  Field,
  FormCard,
  LinkButton,
  PageHeader,
  PageSkeleton,
  SectionCard,
  TextInput,
  Toggle,
  toast,
} from "@/components/admin/kit";

interface HomepageSection {
  id: string;
  section_key: string;
  title: string | null;
  subtitle: string | null;
  content: Record<string, unknown>;
  display_order: number;
  is_active: boolean;
  updated_at: string;
}

interface StoreSettings {
  id: string;
  store_name?: string;
  settings?: Record<string, unknown>;
}

async function fetchSections(): Promise<HomepageSection[]> {
  const res = await fetch("/api/admin/resources/homepage");
  const json = await res.json();
  if (!json.success) throw new Error(json.error?.message || "Failed to load homepage sections");
  return json.data;
}

async function patchSection(id: string, values: Record<string, unknown>) {
  const res = await fetch("/api/admin/resources/homepage", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id, values }),
  });
  const json = await res.json();
  if (!json.success) throw new Error(json.error?.message || "Could not update the section");
  return json.data;
}

function useSections() {
  return useQuery<HomepageSection[]>({
    queryKey: ["admin-resource", "homepage"],
    queryFn: fetchSections,
  });
}

/* -------------------------------------------------------------------------- */
/* Sections manager                                                           */
/* -------------------------------------------------------------------------- */

function SectionsManagerInner() {
  const qc = useQueryClient();
  const { data: sections = [], isLoading, isFetching, isError, error, refetch } = useSections();
  const [dragId, setDragId] = useState<string | null>(null);

  const update = useMutation({
    mutationFn: ({ id, values }: { id: string; values: Record<string, unknown> }) => patchSection(id, values),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-resource", "homepage"] });
      toast("Homepage updated");
    },
    onError: (err: Error) => toast(err.message, "error"),
  });

  const ordered = useMemo(() => [...sections].sort((a, b) => a.display_order - b.display_order), [sections]);

  const move = async (id: string, direction: -1 | 1) => {
    const index = ordered.findIndex((section) => section.id === id);
    const swap = ordered[index + direction];
    if (!swap) return;
    const current = ordered[index];
    await update.mutateAsync({ id: current.id, values: { display_order: swap.display_order } });
    await update.mutateAsync({ id: swap.id, values: { display_order: current.display_order } });
  };

  const dropOn = async (targetId: string) => {
    if (!dragId || dragId === targetId) return;
    const from = ordered.findIndex((section) => section.id === dragId);
    const to = ordered.findIndex((section) => section.id === targetId);
    if (from < 0 || to < 0) return;
    const reordered = [...ordered];
    const [moved] = reordered.splice(from, 1);
    reordered.splice(to, 0, moved);
    setDragId(null);
    for (let index = 0; index < reordered.length; index++) {
      if (reordered[index].display_order !== index) {
        await update.mutateAsync({ id: reordered[index].id, values: { display_order: index } });
      }
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Homepage"
        description="Reorder, show or hide every section of the storefront homepage."
        actions={
          <>
            <LinkButton href="/admin/homepage/announcement" variant="secondary"><Megaphone className="h-3.5 w-3.5" /> Announcement bar</LinkButton>
            <LinkButton href="/admin/homepage/banners" variant="secondary"><ImageIcon className="h-3.5 w-3.5" /> Banners</LinkButton>
            <Button variant="secondary" onClick={() => refetch()} disabled={isFetching}>
              <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? "animate-spin" : ""}`} /> Refresh
            </Button>
          </>
        }
      />

      {isError ? (
        <ErrorState title="Couldn't load the homepage" description={error instanceof Error ? error.message : undefined} onRetry={() => refetch()} />
      ) : isLoading ? (
        <PageSkeleton rows={3} />
      ) : (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_400px]">
          <SectionCard title="Sections" description="Drag to reorder, toggle visibility, or edit content.">
            <ul className="space-y-2">
              {ordered.map((section, index) => (
                <li
                  key={section.id}
                  draggable
                  onDragStart={() => setDragId(section.id)}
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={() => dropOn(section.id)}
                  className="flex flex-wrap items-center gap-2 rounded-[12px] border border-[var(--gn-border)] bg-[var(--gn-surface)] px-3 py-2.5 transition hover:border-[var(--gn-mint-strong)]"
                >
                  <GripVertical className="h-4 w-4 shrink-0 cursor-grab text-[var(--gn-text-muted)]" aria-hidden="true" />
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] bg-[var(--gn-mint)] text-[var(--gn-primary)]">
                    <LayoutTemplate className="h-3.5 w-3.5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[12px] font-semibold text-[var(--gn-text)]">{section.title || section.section_key}</span>
                    <span className="block truncate text-[9.5px] text-[var(--gn-text-muted)]">{section.section_key} · order {section.display_order}</span>
                  </span>
                  <span className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => move(section.id, -1)}
                      disabled={index === 0}
                      aria-label={`Move ${section.title ?? section.section_key} up`}
                      className="rounded-full p-1 text-[var(--gn-text-muted)] transition hover:bg-[var(--gn-mint)]/60 hover:text-[var(--gn-text)] disabled:cursor-not-allowed disabled:bg-[var(--gn-neutral-bg)] disabled:text-[var(--gn-neutral-text)]"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => move(section.id, 1)}
                      disabled={index === ordered.length - 1}
                      aria-label={`Move ${section.title ?? section.section_key} down`}
                      className="rounded-full p-1 text-[var(--gn-text-muted)] transition hover:bg-[var(--gn-mint)]/60 hover:text-[var(--gn-text)] disabled:cursor-not-allowed disabled:bg-[var(--gn-neutral-bg)] disabled:text-[var(--gn-neutral-text)]"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => update.mutate({ id: section.id, values: { is_active: !section.is_active } })}
                      aria-label={section.is_active ? "Hide section" : "Show section"}
                      aria-pressed={section.is_active}
                      className={`rounded-full p-1 transition ${section.is_active ? "text-[var(--gn-primary)] hover:bg-[var(--gn-mint)]" : "text-[var(--gn-text-muted)] hover:bg-[var(--gn-surface-sage)]"}`}
                    >
                      {section.is_active ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                    </button>
                    <Link
                      href={`/admin/homepage/sections/${section.id}/edit`}
                      aria-label={`Edit ${section.title ?? section.section_key}`}
                      className="rounded-full p-1 text-[var(--gn-text-muted)] transition hover:bg-[var(--gn-mint)] hover:text-[var(--gn-text)]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Link>
                  </span>
                </li>
              ))}
              {ordered.length === 0 ? (
                <li className="py-8 text-center text-[11.5px] text-[var(--gn-text-muted)]">No homepage sections found. Run the storefront seed to create them.</li>
              ) : null}
            </ul>
          </SectionCard>

          <div className="xl:sticky xl:top-4 xl:self-start">
            <SectionCard title="Live preview" description="A structural preview of the storefront home.">
              <div className="overflow-hidden rounded-[12px] border border-[var(--gn-border)] bg-[#f7f9f7]">
                <div className="flex items-center justify-between border-b border-[#e5ebe6] bg-white px-3 py-2">
                  <span className="text-[10px] font-bold text-[#0c2e1f]">GreenNest</span>
                  <span className="flex gap-1.5 text-[7px] text-[#6b7a71]">
                    <span>Shop</span><span>Plant care</span><span>About</span><span>Contact</span>
                  </span>
                </div>
                <div className="max-h-[420px] space-y-1.5 overflow-y-auto p-2">
                  {ordered.filter((section) => section.is_active).map((section) => (
                    <div key={section.id} className="rounded-[8px] border border-[#e2ebe4] bg-white px-2.5 py-2">
                      <p className="truncate text-[8.5px] font-semibold text-[#0c2e1f]">{section.title || section.section_key}</p>
                      {section.subtitle ? <p className="truncate text-[7px] text-[#6b7a71]">{section.subtitle}</p> : null}
                      <div className="mt-1.5 flex gap-1">
                        {[0, 1, 2].map((index) => (
                          <div key={index} className="h-8 flex-1 rounded-[5px] bg-[#e3f1e8]">
                            <div className="m-1 h-2 w-2/3 rounded bg-[#bff0d0]" />
                            <div className="mx-1 h-1 w-1/2 rounded bg-[#d9e8de]" />
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                  {ordered.filter((section) => section.is_active).length === 0 ? (
                    <p className="py-8 text-center text-[9px] text-[#6b7a71]">All sections are hidden.</p>
                  ) : null}
                </div>
              </div>
            </SectionCard>
          </div>
        </div>
      )}
    </div>
  );
}

export function HomepageSectionsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <SectionsManagerInner />
    </Suspense>
  );
}

/* -------------------------------------------------------------------------- */
/* Announcement bar                                                           */
/* -------------------------------------------------------------------------- */

export function AnnouncementPage() {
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

  const announcement = useMemo(() => {
    const raw = (data?.settings?.announcement ?? {}) as Record<string, unknown>;
    return {
      text: String(raw.text ?? ""),
      link: String(raw.link ?? ""),
      is_active: raw.is_active === undefined ? true : Boolean(raw.is_active),
    };
  }, [data]);

  const [form, setForm] = useState<{ text: string; link: string; is_active: boolean } | null>(null);
  const value = form ?? announcement;

  const save = useMutation({
    mutationFn: async () => {
      if (!data?.id) throw new Error("Store settings are not initialised yet");
      const nextSettings = { ...(data.settings ?? {}), announcement: value };
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: data.id, values: { settings: nextSettings } }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error?.message || "Could not save the announcement");
      return json.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-store-settings"] });
      toast("Announcement saved");
      setForm(null);
    },
    onError: (err: Error) => toast(err.message, "error"),
  });

  if (isLoading) return <PageSkeleton rows={2} />;
  if (isError) return <ErrorState title="Couldn't load store settings" description={error instanceof Error ? error.message : undefined} onRetry={() => refetch()} />;

  return (
    <div className="space-y-4">
      <PageHeader
        backHref="/admin/homepage"
        backLabel="Back to homepage"
        breadcrumbs={[{ label: "Homepage", href: "/admin/homepage" }, { label: "Announcement" }]}
        title="Announcement bar"
        description="The thin message strip shown above the storefront navigation."
      />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <FormCard title="Message">
          <Field label="Announcement text" hint="Keep it short; it scrolls on small screens.">
            <TextInput value={value.text} onChange={(event) => setForm({ ...value, text: event.target.value })} placeholder="Free shipping on orders above ₹999" />
          </Field>
          <Field label="Link (optional)">
            <TextInput value={value.link} onChange={(event) => setForm({ ...value, link: event.target.value })} placeholder="/shop" />
          </Field>
          <Toggle checked={value.is_active} onChange={(checked) => setForm({ ...value, is_active: checked })} label="Show the announcement bar" />
        </FormCard>
        <div className="space-y-4 xl:sticky xl:top-4 xl:self-start">
          <SectionCard title="Preview">
            <div className="overflow-hidden rounded-[10px] border border-[var(--gn-border)]">
              <div className="flex items-center justify-center bg-[var(--gn-btn)] px-3 py-2 text-center text-[10px] font-medium text-[var(--gn-btn-text)]">
                {value.text || "Your announcement text"}
              </div>
              <div className="flex items-center justify-between bg-white px-3 py-2 dark:bg-[var(--gn-surface)]">
                <span className="text-[10px] font-bold text-[var(--gn-text)]">GreenNest</span>
                <span className="flex gap-2 text-[7.5px] text-[var(--gn-text-muted)]"><span>Shop</span><span>Plant care</span><span>About</span></span>
              </div>
            </div>
          </SectionCard>
          <Button className="w-full" onClick={() => save.mutate()} loading={save.isPending}>
            <Save className="h-3.5 w-3.5" /> Save announcement
          </Button>
        </div>
      </div>
    </div>
  );
}
