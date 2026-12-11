"use client";

import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  Copy,
  Download,
  Eye,
  FileText,
  LayoutGrid,
  Loader2,
  MoreHorizontal,
  Pencil,
  Plus,
  RefreshCw,
  Rows3,
  Table2,
  Trash2,
} from "lucide-react";
import { formatINR } from "@/lib/utils";
import { StatusBadge } from "@/components/shared/status-badge";
import { getAdminResource, type AdminResourceField, type AdminResourceColumn, type AdminResourceConfig } from "@/lib/admin-resources";
import {
  BulkBar,
  Button,
  Card,
  CountPill,
  DangerZone,
  DataTable,
  DetailRow,
  Dropdown,
  EmptyState,
  ErrorState,
  Field,
  FilterBar,
  FilterSelect,
  FormCard,
  LinkButton,
  MenuItem,
  PageHeader,
  PageSkeleton,
  Pagination,
  SectionCard,
  Select,
  StatCard,
  StatGrid,
  StickyActionBar,
  StickySummary,
  Tabs,
  TextArea,
  TextInput,
  Toggle,
  formatDate,
  formatDateTime,
  toast,
  useUrlState,
  type TableColumn,
} from "@/components/admin/kit";

type Row = Record<string, unknown>;

const CURRENCY_FIELDS = [
  "total_amount",
  "amount",
  "total_spent",
  "regular_price",
  "sale_price",
  "discount_value",
  "charge",
  "base_charge",
  "unit_cost",
  "subtotal",
  "discount_amount",
];

const FORM_SECTIONS: Record<string, Array<{ title: string; description?: string; keys: string[] }>> = {
  products: [
    { title: "Basic info", description: "What the product is called and how it reads on the storefront.", keys: ["name", "slug", "short_desc", "description", "tags"] },
    { title: "Pricing", description: "Regular, sale and per-kilogram pricing.", keys: ["regular_price", "sale_price", "price_per_kg", "pricing_type"] },
    { title: "Inventory", description: "Stock keeping unit used by the inventory pages.", keys: ["sku"] },
  ],
  content: [
    { title: "Post", description: "Title, permalink and the article body.", keys: ["title", "slug", "excerpt", "content", "featured_image", "category_id"] },
    { title: "Publishing", description: "When the post goes live.", keys: ["status", "published_at"] },
  ],
  coupons: [
    { title: "Code & discount", description: "What customers type and what they get.", keys: ["code", "description", "discount_type", "discount_value", "max_discount"] },
    { title: "Conditions & limits", description: "Minimum spend, caps and the active window.", keys: ["min_order_value", "usage_limit", "per_phone_limit", "starts_at", "expires_at"] },
  ],
  "homepage-banners": [
    { title: "Banner content", keys: ["title", "subtitle", "button_label", "link_url"] },
    { title: "Artwork & schedule", keys: ["image_url", "mobile_image_url", "starts_at", "ends_at", "display_order"] },
  ],
  "blog-categories": [{ title: "Category", keys: ["name", "slug", "description", "display_order"] }],
  faqs: [{ title: "FAQ", keys: ["question", "answer", "category", "display_order"] }],
  testimonials: [{ title: "Testimonial", keys: ["name", "role", "content", "rating", "avatar_url", "display_order"] }],
  "static-pages": [
    { title: "Page", keys: ["title", "slug", "content"] },
    { title: "Publishing", keys: ["status", "published_at"] },
  ],
};

function humanize(key: string) {
  return key.replace(/\./g, " · ").replace(/_/g, " ");
}

function isScalar(value: unknown): value is string | number | boolean | null {
  return value === null || ["string", "number", "boolean"].includes(typeof value);
}

function getPath(row: Row, path: string): unknown {
  return path.split(".").reduce<unknown>((acc, key) => {
    if (acc && typeof acc === "object") return (acc as Row)[key];
    return undefined;
  }, row);
}

function hasColumn(row: Row, path: string): boolean {
  const [head, ...rest] = path.split(".");
  if (!(head in row)) return false;
  if (rest.length === 0) return true;
  const value = row[head];
  return value && typeof value === "object" ? hasColumn(value as Row, rest.join(".")) : false;
}

function stringValue(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

function recordTitle(resourceKey: string, row: Row | undefined): string {
  if (!row) return "Record";
  for (const key of ["name", "title", "code", "subject", "order_number", "ticket_number", "email", "batch_number", "pincode"]) {
    const value = row[key];
    if (typeof value === "string" && value.trim()) return value;
  }
  for (const [key, value] of Object.entries(row)) {
    if (key === "id" || !isScalar(value)) continue;
    if (typeof value === "string" && value.trim()) return value;
  }
  return `${resourceKey} ${String(row.id ?? "").slice(0, 8)}`;
}

function autoFields(row: Row | undefined): AdminResourceField[] {
  if (!row) return [];
  return Object.keys(row)
    .filter(
      (key) =>
        !["id", "created_at", "updated_at"].includes(key) &&
        isScalar(row[key]) &&
        typeof row[key] !== "object"
    )
    .map((key) => {
      const value = row[key];
      return {
        key,
        label: humanize(key),
        type:
          typeof value === "boolean"
            ? ("boolean" as const)
            : typeof value === "number"
              ? ("number" as const)
              : typeof value === "string" && value.length > 90
                ? ("textarea" as const)
                : ("text" as const),
      };
    });
}

async function fetchRows(resourceKey: string, search: string): Promise<Row[]> {
  const res = await fetch(
    `/api/admin/resources/${resourceKey}?search=${encodeURIComponent(search)}`
  );
  const json = await res.json();
  if (!json.success) throw new Error(json.error?.message || "Failed to load records");
  return json.data as Row[];
}

async function fetchRecord(resourceKey: string, id: string): Promise<Row> {
  const res = await fetch(`/api/admin/resources/${resourceKey}?id=${encodeURIComponent(id)}`);
  const json = await res.json();
  if (!json.success) throw new Error(json.error?.message || "Record not found");
  return json.data as Row;
}

function downloadCsv(filename: string, headers: string[], rows: string[][]) {
  const escape = (value: string) => `"${value.replace(/"/g, '""')}"`;
  const csv = [headers, ...rows].map((row) => row.map(escape).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

/* -------------------------------------------------------------------------- */
/* List                                                                       */
/* -------------------------------------------------------------------------- */

function ResourceListInner({
  resourceKey,
  basePath,
  allowGrid = false,
  summary,
}: {
  resourceKey: string;
  basePath: string;
  allowGrid?: boolean;
  summary?: Array<{ label: string; kind: "count" | "sum" | "truthy" | "status"; field?: string; value?: string; tone?: "mint" | "green" | "amber" | "pink" }>;
}) {
  const resource = getAdminResource(resourceKey);
  if (!resource) {
    return <ErrorState title="Unknown admin resource" description={resourceKey} />;
  }
  return (
    <ResourceListReady
      resource={resource}
      resourceKey={resourceKey}
      basePath={basePath}
      allowGrid={allowGrid}
      summary={summary}
    />
  );
}

function ResourceListReady({
  resource,
  resourceKey,
  basePath,
  allowGrid = false,
  summary,
}: {
  resource: AdminResourceConfig;
  resourceKey: string;
  basePath: string;
  allowGrid?: boolean;
  summary?: Array<{ label: string; kind: "count" | "sum" | "truthy" | "status"; field?: string; value?: string; tone?: "mint" | "green" | "amber" | "pink" }>;
}) {
  const router = useRouter();
  const qc = useQueryClient();
  const { get, set } = useUrlState();
  const search = get("q");
  const tab = get("tab", "ALL");
  const sort = get("sort");
  const dir = get("dir", "desc") as "asc" | "desc";
  const page = Math.max(1, Number(get("page", "1")));
  const pageSize = Math.max(10, Number(get("size", "20")));
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [armedDelete, setArmedDelete] = useState<string | null>(null);
  const [bulkArmed, setBulkArmed] = useState(false);
  const [view, setView] = useState<"table" | "grid">("table");
  const [hiddenColumns, setHiddenColumns] = useState<string[]>([]);

  const {
    data: rows = [],
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useQuery<Row[]>({
    queryKey: ["admin-resource", resourceKey, search],
    queryFn: () => fetchRows(resourceKey, search),
    enabled: Boolean(resource),
  });

  const remove = useMutation({
    mutationFn: async (ids: string[]) => {
      for (const id of ids) {
        const res = await fetch(
          `/api/admin/resources/${resourceKey}?id=${encodeURIComponent(id)}`,
          { method: "DELETE" }
        );
        const json = await res.json();
        if (!json.success) throw new Error(json.error?.message || "Could not delete record");
      }
      return ids;
    },
    onSuccess: (ids) => {
      qc.invalidateQueries({ queryKey: ["admin-resource", resourceKey] });
      setSelected(new Set());
      setArmedDelete(null);
      setBulkArmed(false);
      toast(`${ids.length} ${ids.length === 1 ? resource?.singular.toLowerCase() : resource?.label.toLowerCase()} deleted`);
    },
    onError: (err: Error) => toast(err.message, "error"),
  });

  const columns: AdminResourceColumn[] = resource.columns === "auto"
    ? Object.keys(rows[0] ?? {}).filter((key) => key !== "id" && isScalar(rows[0]?.[key])).slice(0, 7).map((key) => ({ key, label: humanize(key) }))
    : resource.columns;

  const tabOptions = useMemo(() => {
    const field = resource.fields !== "auto" ? resource.fields.find((item) => item.type === "select") : undefined;
    if (!field || !field.options) return [];
    return [{ value: "ALL", label: "All" }, ...field.options];
  }, [resource]);

  const tabField = useMemo(() => {
    if (resource.fields === "auto") return "status";
    return resource.fields.find((item) => item.type === "select")?.key ?? "status";
  }, [resource]);

  const filtered = useMemo(() => {
    let next = rows;
    if (tab !== "ALL" && tabOptions.length > 0) {
      next = next.filter((row) => String(row[tabField] ?? "") === tab);
    }
    if (sort) {
      next = [...next].sort((a, b) => {
        const av = getPath(a, sort);
        const bv = getPath(b, sort);
        const an = Number(av);
        const bn = Number(bv);
        const result =
          !Number.isNaN(an) && !Number.isNaN(bn) && av !== "" && bv !== ""
            ? an - bn
            : String(av ?? "").localeCompare(String(bv ?? ""));
        return dir === "asc" ? result : -result;
      });
    }
    return next;
  }, [rows, tab, tabOptions, tabField, sort, dir]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, pageCount);
  const paged = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const counts = useMemo(() => {
    const map: Record<string, number> = { ALL: rows.length };
    for (const row of rows) {
      const value = String(row[tabField] ?? "");
      map[value] = (map[value] || 0) + 1;
    }
    return map;
  }, [rows, tabField]);

  const stats = useMemo(() => {
    if (summary && summary.length > 0) {
      return summary.map((item) => {
        if (item.kind === "count") return { ...item, value: rows.length };
        if (item.kind === "truthy") {
          return { ...item, value: rows.filter((row) => Boolean(row[item.field ?? "is_active"])).length };
        }
        if (item.kind === "status") {
          return { ...item, value: rows.filter((row) => String(row[item.field ?? "status"]) === item.value).length };
        }
        const total = rows.reduce((sum, row) => sum + Number(getPath(row, item.field ?? "") ?? 0), 0);
        return { ...item, value: formatINR(total) };
      });
    }
    const currencyField = CURRENCY_FIELDS.find((key) => rows.some((row) => row[key] !== undefined));
    const activeField = rows.some((row) => row.is_active !== undefined)
      ? "is_active"
      : rows.some((row) => row.status !== undefined)
        ? "status"
        : undefined;
    const activeValue = activeField === "status" ? "PUBLISHED" : true;
    const activeCount = activeField
      ? rows.filter((row) => row[activeField] === activeValue).length
      : rows.length;
    const needsAttention = activeField ? rows.length - activeCount : 0;
    const totalValue = currencyField
      ? rows.reduce((sum, row) => sum + Number(row[currencyField] ?? 0), 0)
      : null;
    return [
      { label: `Total ${resource.label.toLowerCase()}`, value: rows.length, tone: "mint" as const },
      { label: "Active", value: activeCount, tone: "green" as const },
      { label: "Needs attention", value: needsAttention, tone: "amber" as const },
      {
        label: currencyField ? `Total ${humanize(currencyField)}` : "Shown",
        value: totalValue !== null ? formatINR(totalValue) : rows.length,
        tone: "pink" as const,
      },
    ];
  }, [rows, resource.label, summary]);

  const tableColumns: TableColumn<Row>[] = columns.map((column) => ({
    key: column.key,
    label: column.label,
    sortable: true,
    render: (row) => {
      const value = getPath(row, column.key);
      if (column.format === "currency") return <span className="tabular-nums">{formatINR(value as number)}</span>;
      if (column.format === "date") return <span className="whitespace-nowrap text-[11px] text-[var(--gn-text-muted)]">{formatDate(value as string)}</span>;
      if (column.format === "status") return <StatusBadge status={String(value ?? "")} />;
      if (column.format === "boolean" || typeof value === "boolean") {
        return (
          <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9.5px] font-medium ${value ? "bg-[var(--gn-positive-bg)] text-[var(--gn-positive-text)]" : "bg-[var(--gn-neutral-bg)] text-[var(--gn-neutral-text)]"}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${value ? "bg-[var(--gn-positive-text)]" : "bg-[var(--gn-neutral-text)]"}`} />
            {value ? "Yes" : "No"}
          </span>
        );
      }
      if (value === null || value === undefined || value === "") {
        return <span className="text-[var(--gn-text-muted)]/50">—</span>;
      }
      const text = String(value);
      return <span className="block max-w-[240px] truncate" title={text}>{text}</span>;
    },
  }));

  const exportCsv = () => {
    downloadCsv(
      `${resourceKey}-${new Date().toISOString().slice(0, 10)}.csv`,
      columns.map((column) => column.label),
      filtered.map((row) => columns.map((column) => stringValue(getPath(row, column.key))))
    );
    toast("CSV exported");
  };

  const canCreate = !resource.readOnly && resource.canCreate !== false;

  return (
    <div className="space-y-4">
      <PageHeader
        title={resource.label}
        description={resource.description}
        actions={
          <>
            <Button variant="secondary" onClick={() => refetch()} disabled={isFetching}>
              {isFetching ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
              Refresh
            </Button>
            {canCreate ? (
              <LinkButton href={`${basePath}/new`}>
                <Plus className="h-3.5 w-3.5" /> Add {resource.singular.toLowerCase()}
              </LinkButton>
            ) : null}
          </>
        }
      />

      <StatGrid>
        {stats.map((stat) => (
          <StatCard
            key={stat.label}
            label={stat.label}
            value={stat.value}
            tone={stat.tone}
            icon={FileText}
          />
        ))}
      </StatGrid>

      <div className="space-y-3">
        {tabOptions.length > 0 ? (
          <Tabs tabs={tabOptions.map((option) => ({ ...option, count: counts[option.value] ?? 0 }))} />
        ) : null}

        <FilterBar
          searchPlaceholder={`Search ${resource.label.toLowerCase()}...`}
          searchParam="q"
          showSearch={resource.searchFields.length > 0}
          activeCount={[search, tab !== "ALL" ? tab : "", sort].filter(Boolean).length}
          onClear={() => set({ q: null, tab: null, sort: null, dir: null, page: null }, [])}
        >
          {tabOptions.length > 0 ? (
            <FilterSelect
              param="tab"
              label="Status"
              options={tabOptions}
            />
          ) : null}
          {allowGrid ? (
            <span className="inline-flex items-center gap-0.5 rounded-full border border-[var(--gn-border)] bg-[var(--gn-surface)] p-0.5">
              <button
                type="button"
                onClick={() => setView("table")}
                aria-label="Table view"
                aria-pressed={view === "table"}
                className={`flex h-7 w-7 items-center justify-center rounded-full transition ${view === "table" ? "bg-[var(--gn-mint)] text-[var(--gn-primary)]" : "text-[var(--gn-text-muted)]"}`}
              >
                <Table2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setView("grid")}
                aria-label="Grid view"
                aria-pressed={view === "grid"}
                className={`flex h-7 w-7 items-center justify-center rounded-full transition ${view === "grid" ? "bg-[var(--gn-mint)] text-[var(--gn-primary)]" : "text-[var(--gn-text-muted)]"}`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
              </button>
            </span>
          ) : null}
          <Button variant="ghost" size="sm" onClick={exportCsv}>
            <Download className="h-3.5 w-3.5" /> Export
          </Button>
        </FilterBar>

        <BulkBar count={selected.size} onClear={() => setSelected(new Set())}>
          <Button variant="soft" size="sm" onClick={() => setBulkArmed(true)}>
            <Trash2 className="h-3 w-3" /> Delete selected
          </Button>
          <Button variant="secondary" size="sm" onClick={exportCsv}>
            <Download className="h-3 w-3" /> Export
          </Button>
          {bulkArmed ? (
            <span className="flex items-center gap-1.5 rounded-full bg-white/70 px-2 py-1 dark:bg-black/20">
              <button
                type="button"
                onClick={() => remove.mutate([...selected])}
                disabled={remove.isPending}
                className="rounded-full bg-red-600 px-2.5 py-1 text-[10px] font-semibold text-white shadow-sm transition hover:bg-red-700 disabled:cursor-not-allowed disabled:bg-red-400"
              >
                {remove.isPending ? "Deleting..." : `Confirm delete ${selected.size}`}
              </button>
              <button
                type="button"
                onClick={() => setBulkArmed(false)}
                className="rounded-full border border-[var(--gn-border)] bg-[var(--gn-surface)] px-2 py-1 text-[10px] font-medium text-[var(--gn-text)] transition hover:bg-[var(--gn-surface-sage)]"
              >
                Cancel
              </button>
            </span>
          ) : null}
        </BulkBar>

        {allowGrid && view === "grid" && !isLoading && !isError ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {paged.length === 0 ? (
              <Card className="sm:col-span-2 xl:col-span-3">
                <EmptyState title={`No ${resource.label.toLowerCase()} yet`} description="Create your first record to see it here." />
              </Card>
            ) : (
              paged.map((row) => {
                const title = recordTitle(resourceKey, row);
                const image = String(row.image_url ?? row.cover_image ?? row.url ?? "");
                return (
                  <Card key={String(row.id)} className="gn-lift flex flex-col gap-3">
                    <div className="flex items-start justify-between gap-2">
                      <span className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-[11px] bg-[var(--gn-mint)] text-[var(--gn-primary)]">
                        {image ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={image} alt="" className="h-full w-full object-cover" />
                        ) : (
                          <FileText className="h-4 w-4" />
                        )}
                      </span>
                      <Dropdown trigger={<span className="flex h-7 w-7 items-center justify-center rounded-full border border-[var(--gn-border)] text-[var(--gn-text-muted)]"><MoreHorizontal className="h-3.5 w-3.5" /></span>} label="Row actions">
                        {(close) => (
                          <>
                            <MenuItem href={`${basePath}/${row.id}`} icon={Eye} onClick={close}>View</MenuItem>
                            {!resource.readOnly ? <MenuItem href={`${basePath}/${row.id}/edit`} icon={Pencil} onClick={close}>Edit</MenuItem> : null}
                          </>
                        )}
                      </Dropdown>
                    </div>
                    <Link href={`${basePath}/${row.id}`} className="min-w-0">
                      <p className="truncate text-[13px] font-semibold text-[var(--gn-text)]">{title}</p>
                      <p className="mt-0.5 truncate text-[10.5px] text-[var(--gn-text-muted)]">
                        {String(row.slug ?? row.email ?? row.phone ?? row.id)}
                      </p>
                    </Link>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {row.status ? <StatusBadge status={String(row.status)} /> : null}
                      {row.is_active !== undefined ? (
                        <span className={`rounded-full px-2 py-0.5 text-[9.5px] font-medium ${row.is_active ? "bg-[var(--gn-positive-bg)] text-[var(--gn-positive-text)]" : "bg-[var(--gn-neutral-bg)] text-[var(--gn-neutral-text)]"}`}>
                          {row.is_active ? "Active" : "Inactive"}
                        </span>
                      ) : null}
                      {typeof row.regular_price !== "undefined" ? (
                        <span className="text-[11px] font-semibold tabular-nums text-[var(--gn-text)]">{formatINR(row.regular_price as number)}</span>
                      ) : null}
                    </div>
                  </Card>
                );
              })
            )}
          </div>
        ) : (
          <DataTable
            rows={paged}
            columns={tableColumns}
            getId={(row) => String(row.id)}
            isLoading={isLoading}
            isError={isError}
            error={error}
            onRetry={() => refetch()}
            onRowClick={(row) => router.push(`${basePath}/${row.id}`)}
            selected={selected}
            onSelectedChange={setSelected}
            sort={sort ? { key: sort, dir } : null}
            onSortChange={(next) => set({ sort: next?.key ?? null, dir: next?.dir ?? null })}
            hiddenColumns={hiddenColumns}
            onHiddenColumnsChange={setHiddenColumns}
            emptyTitle={search ? "No matching records" : `No ${resource.label.toLowerCase()} yet`}
            emptyDescription={search ? "Try a different search term." : canCreate ? `Create your first ${resource.singular.toLowerCase()} to see it here.` : "Records will appear here once they exist."}
            emptyAction={canCreate ? <LinkButton href={`${basePath}/new`} size="sm"><Plus className="h-3 w-3" /> Add {resource.singular.toLowerCase()}</LinkButton> : undefined}
            rowActions={(row) =>
              armedDelete === String(row.id) ? (
                <span className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => remove.mutate([String(row.id)])}
                    disabled={remove.isPending}
                    className="rounded-full bg-red-600 px-2.5 py-1 text-[10px] font-semibold text-white shadow-sm transition hover:bg-red-700 disabled:cursor-not-allowed disabled:bg-red-400"
                  >
                    Confirm delete
                  </button>
                  <button
                    type="button"
                    onClick={() => setArmedDelete(null)}
                    className="rounded-full border border-[var(--gn-border)] bg-[var(--gn-surface)] px-2 py-1 text-[10px] font-medium text-[var(--gn-text)] transition hover:bg-[var(--gn-surface-sage)]"
                  >
                    Cancel
                  </button>
                </span>
              ) : (
                <Dropdown
                  trigger={
                    <span className="flex h-7 w-7 items-center justify-center rounded-full text-[var(--gn-text-muted)] transition hover:bg-[var(--gn-mint)]/60 hover:text-[var(--gn-text)]">
                      <MoreHorizontal className="h-3.5 w-3.5" />
                    </span>
                  }
                  label={`Actions for ${recordTitle(resourceKey, row)}`}
                >
                  {(close) => (
                    <>
                      <MenuItem href={`${basePath}/${row.id}`} icon={Eye} onClick={close}>View</MenuItem>
                      {!resource.readOnly ? <MenuItem href={`${basePath}/${row.id}/edit`} icon={Pencil} onClick={close}>Edit</MenuItem> : null}
                      {canCreate ? <MenuItem href={`${basePath}/new?duplicate=${row.id}`} icon={Copy} onClick={close}>Duplicate</MenuItem> : null}
                      {!resource.readOnly && resource.canDelete !== false ? (
                        <MenuItem
                          icon={Trash2}
                          tone="danger"
                          onClick={() => {
                            close();
                            setArmedDelete(String(row.id));
                          }}
                        >
                          Delete
                        </MenuItem>
                      ) : null}
                    </>
                  )}
                </Dropdown>
              )
            }
            footer={
              <Pagination
                page={safePage}
                pageSize={pageSize}
                total={filtered.length}
                onPageChange={(next) => set({ page: next })}
                onPageSizeChange={(size) => set({ size, page: null })}
              />
            }
          />
        )}

        {allowGrid && view === "grid" ? (
          <Pagination
            page={safePage}
            pageSize={pageSize}
            total={filtered.length}
            onPageChange={(next) => set({ page: next })}
            onPageSizeChange={(size) => set({ size, page: null })}
          />
        ) : null}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Public list wrapper                                                        */
/* -------------------------------------------------------------------------- */

export function ResourceListPage(props: {
  resourceKey: string;
  basePath: string;
  allowGrid?: boolean;
  summary?: Array<{ label: string; kind: "count" | "sum" | "truthy" | "status"; field?: string; value?: string; tone?: "mint" | "green" | "amber" | "pink" }>;
}) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ResourceListInner {...props} />
    </Suspense>
  );
}

/* -------------------------------------------------------------------------- */
/* Form                                                                       */
/* -------------------------------------------------------------------------- */

function useResourceForm(resourceKey: string, mode: "new" | "edit") {
  const params = useParams<{ id?: string }>();
  const searchParams = useSearchParams();
  const duplicate = searchParams.get("duplicate");
  const id = mode === "edit" ? params?.id : undefined;
  const resource = getAdminResource(resourceKey);

  const recordQuery = useQuery<Row>({
    queryKey: ["admin-resource", resourceKey, "record", id ?? duplicate ?? "new"],
    queryFn: () => fetchRecord(resourceKey, (id ?? duplicate) as string),
    enabled: Boolean(resource && (id || duplicate)),
  });

  const firstRowQuery = useQuery<Row[]>({
    queryKey: ["admin-resource", resourceKey, "schema"],
    queryFn: () => fetchRows(resourceKey, ""),
    enabled: Boolean(resource) && !id && !duplicate,
  });

  const source = recordQuery.data ?? firstRowQuery.data?.[0];
  const fields = useMemo(() => {
    if (!resource) return [];
    const resolved = resource.fields !== "auto" ? resource.fields : autoFields(source);
    if (!source) return resolved;
    // Hide fields whose column is not present in the live table (e.g. an
    // unapplied additive migration) instead of failing on save.
    return resolved.filter((field) => hasColumn(source, field.key));
  }, [resource, source]);

  return { resource, id, duplicate, recordQuery, firstRowQuery, source, fields };
}

function buildInitialValues(fields: AdminResourceField[], source?: Row): Record<string, string | boolean> {
  const values: Record<string, string | boolean> = {};
  for (const field of fields) {
    const value = source ? getPath(source, field.key) : undefined;
    if (field.type === "boolean") values[field.key] = source ? Boolean(value) : true;
    else if (field.type === "json") values[field.key] = value ? JSON.stringify(value, null, 2) : "{}";
    else if (field.type === "tags") values[field.key] = Array.isArray(value) ? value.join(", ") : String(value ?? "");
    else if (field.type === "date") values[field.key] = value ? String(value).slice(0, 10) : "";
    else values[field.key] = value === null || value === undefined ? "" : String(value);
  }
  return values;
}

function buildPayload(
  fields: AdminResourceField[],
  values: Record<string, string | boolean>
): { payload: Row; errors: Record<string, string> } {
  const payload: Row = {};
  const errors: Record<string, string> = {};
  for (const field of fields) {
    const raw = values[field.key];
    if (field.required && (raw === "" || raw === undefined || raw === null)) {
      errors[field.key] = `${field.label} is required`;
      continue;
    }
    if (field.type === "boolean") payload[field.key] = Boolean(raw);
    else if (field.type === "tags") {
      payload[field.key] = String(raw ?? "")
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean);
    } else if (field.type === "json") {
      try {
        const parsed = JSON.parse(String(raw || "{}"));
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
          errors[field.key] = `${field.label} must be a JSON object`;
        } else payload[field.key] = parsed;
      } catch {
        errors[field.key] = `${field.label} must be valid JSON`;
      }
    } else if (raw === "" || raw === undefined) payload[field.key] = null;
    else if (field.type === "number") {
      const num = Number(raw);
      if (Number.isNaN(num)) errors[field.key] = `${field.label} must be a number`;
      else payload[field.key] = num;
    } else if (field.type === "date") {
      const date = new Date(String(raw));
      payload[field.key] = Number.isNaN(date.getTime()) ? String(raw) : date.toISOString();
    } else payload[field.key] = raw;
  }
  return { payload, errors };
}

function FieldControl({
  field,
  value,
  onChange,
  error,
}: {
  field: AdminResourceField;
  value: string | boolean;
  onChange: (value: string | boolean) => void;
  error?: string;
}) {
  const { data: optionRows = [] } = useQuery<Row[]>({
    queryKey: ["admin-resource", field.optionsResource, "options"],
    queryFn: () => fetchRows(field.optionsResource as string, ""),
    enabled: Boolean(field.optionsResource),
    staleTime: 60_000,
  });
  const options = field.options ??
    optionRows.map((row) => ({
      value: String(row.id),
      label: String(row.name ?? row.title ?? row.code ?? row.batch_number ?? row.pincode ?? row.id),
    }));

  if (field.type === "boolean") {
    return (
      <Toggle
        checked={Boolean(value)}
        onChange={onChange}
        label={field.label}
        description={field.placeholder}
        disabled={field.readOnly}
      />
    );
  }
  return (
    <Field label={field.label} required={field.required} error={error} hint={field.placeholder}>
      {field.type === "textarea" || field.type === "json" ? (
        <TextArea
          rows={field.type === "json" ? 10 : 4}
          value={String(value ?? "")}
          readOnly={field.readOnly}
          onChange={(event) => onChange(event.target.value)}
          className={field.type === "json" ? "font-mono text-[11px]" : ""}
        />
      ) : field.type === "select" ? (
        <Select
          value={String(value ?? "")}
          disabled={field.readOnly}
          onChange={(event) => onChange(event.target.value)}
        >
          <option value="">Select...</option>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>
      ) : (
        <TextInput
          type={field.type === "number" ? "number" : field.type === "date" ? "date" : "text"}
          step="any"
          value={String(value ?? "")}
          readOnly={field.readOnly}
          onChange={(event) => onChange(event.target.value)}
        />
      )}
    </Field>
  );
}

function ResourceFormInner({ resourceKey, mode }: { resourceKey: string; mode: "new" | "edit" }) {
  const router = useRouter();
  const qc = useQueryClient();
  const { resource, id, source, recordQuery, fields } = useResourceForm(resourceKey, mode);
  const [editedValues, setEditedValues] = useState<Record<string, string | boolean> | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [dirty, setDirty] = useState(false);
  const values = editedValues ?? buildInitialValues(fields, source);

  const save = useMutation({
    mutationFn: async () => {
      if (!resource) throw new Error("Unknown resource");
      const { payload, errors: nextErrors } = buildPayload(fields, values);
      setErrors(nextErrors);
      if (Object.keys(nextErrors).length > 0) throw new Error("Fix the highlighted fields");
      const isNew = mode === "new";
      const res = await fetch(`/api/admin/resources/${resourceKey}`, {
        method: isNew ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(isNew ? payload : { id, values: payload }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error?.message || "Could not save changes");
      return json.data as Row;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-resource", resourceKey] });
      toast(`${resource?.singular ?? "Record"} saved`);
      router.push(`/admin/${resourceKey}`);
    },
    onError: (err: Error) => toast(err.message, "error"),
  });

  if (!resource) return <ErrorState title="Unknown admin resource" description={resourceKey} />;
  if (mode === "edit" && recordQuery.isLoading) return <PageSkeleton rows={2} />;
  if (mode === "edit" && recordQuery.isError) {
    return (
      <ErrorState
        title="Couldn't load this record"
        description={recordQuery.error instanceof Error ? recordQuery.error.message : undefined}
        onRetry={() => recordQuery.refetch()}
      />
    );
  }

  const statusField = fields.find((field) => field.key === "status");
  const activeField = fields.find((field) => field.key === "is_active");
  const summaryFields = fields.filter(
    (field) => !["status", "is_active"].includes(field.key) && ["select", "boolean"].includes(field.type ?? "")
  ).slice(0, 4);
  const mainFields = fields.filter(
    (field) => !summaryFields.some((summary) => summary.key === field.key) && field.key !== "status" && field.key !== "is_active"
  );
  const seoFields = mainFields.filter((field) => field.key.startsWith("meta_"));
  const regularFields = mainFields.filter((field) => !field.key.startsWith("meta_"));

  const setValue = (key: string, value: string | boolean) => {
    setEditedValues((current) => ({ ...(current ?? values), [key]: value }));
    setDirty(true);
    setErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  };

  const title = `${mode === "new" ? "Add" : "Edit"} ${resource.singular.toLowerCase()}`;

  const sectionConfig = FORM_SECTIONS[resourceKey];
  const fieldGroups: Array<{ title: string; description?: string; fields: AdminResourceField[] }> = [];
  if (sectionConfig) {
    const used = new Set<string>();
    for (const group of sectionConfig) {
      const groupFields = regularFields.filter((field) => group.keys.includes(field.key));
      groupFields.forEach((field) => used.add(field.key));
      if (groupFields.length > 0) fieldGroups.push({ title: group.title, description: group.description, fields: groupFields });
    }
    const rest = regularFields.filter((field) => !used.has(field.key));
    if (rest.length > 0) fieldGroups.push({ title: "More details", fields: rest });
  } else {
    fieldGroups.push({ title: "Details", description: `Fields stored in ${resource.table}.`, fields: regularFields });
  }

  return (
    <div className="space-y-4">
      <PageHeader
        backHref={`/admin/${resourceKey}`}
        backLabel={`Back to ${resource.label.toLowerCase()}`}
        breadcrumbs={[{ label: resource.label, href: `/admin/${resourceKey}` }, { label: mode === "new" ? "New" : "Edit" }]}
        title={title}
        description={mode === "new" ? `Create a new ${resource.singular.toLowerCase()}.` : `Update this ${resource.singular.toLowerCase()} and save your changes.`}
        actions={
          <Button variant="secondary" onClick={() => router.push(`/admin/${resourceKey}`)}>
            Cancel
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-4">
          {fieldGroups.map((group) => (
            <FormCard key={group.title} title={group.title} description={group.description}>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {group.fields.map((field) => (
                  <div key={field.key} className={field.type === "textarea" || field.type === "json" ? "sm:col-span-2" : undefined}>
                    <FieldControl field={field} value={values[field.key] ?? ""} onChange={(value) => setValue(field.key, value)} error={errors[field.key]} />
                  </div>
                ))}
              </div>
            </FormCard>
          ))}

          {seoFields.length > 0 ? (
            <FormCard title="SEO" description="Search engine metadata for the storefront.">
              <div className="grid grid-cols-1 gap-4">
                {seoFields.map((field) => (
                  <FieldControl key={field.key} field={field} value={values[field.key] ?? ""} onChange={(value) => setValue(field.key, value)} error={errors[field.key]} />
                ))}
                <div className="rounded-[10px] border border-[var(--gn-border)] bg-[var(--gn-app)] p-3">
                  <p className="truncate text-[12px] font-medium text-[#1a0dab] dark:text-[#8ab4f8]">
                    {String(values.meta_title || values.name || values.title || resource.label)}
                  </p>
                  <p className="truncate text-[10px] text-[var(--gn-positive-text)]">
                    greennest.in/{String(values.slug || "page")}
                  </p>
                  <p className="line-clamp-2 text-[10.5px] text-[var(--gn-text-muted)]">
                    {String(values.meta_description || "Your meta description preview appears here.")}
                  </p>
                </div>
              </div>
            </FormCard>
          ) : null}
        </div>

        <StickySummary
          title={mode === "new" ? "Publish" : "Summary"}
          footer={
            <div className="space-y-2">
              <Button className="w-full" onClick={() => save.mutate()} loading={save.isPending}>
                <CheckCircle2 className="h-3.5 w-3.5" /> {mode === "new" ? "Save" : "Save changes"}
              </Button>
              <Button variant="secondary" className="w-full" onClick={() => router.push(`/admin/${resourceKey}`)}>
                Cancel
              </Button>
            </div>
          }
        >
          <div className="space-y-3">
            {statusField ? (
              <FieldControl field={statusField} value={values[statusField.key] ?? ""} onChange={(value) => setValue(statusField.key, value)} error={errors[statusField.key]} />
            ) : null}
            {activeField ? (
              <FieldControl field={activeField} value={values[activeField.key] ?? true} onChange={(value) => setValue(activeField.key, value)} error={errors[activeField.key]} />
            ) : null}
            {summaryFields.map((field) => (
              <FieldControl key={field.key} field={field} value={values[field.key] ?? ""} onChange={(value) => setValue(field.key, value)} error={errors[field.key]} />
            ))}
            {mode === "edit" && source ? (
              <dl className="border-t border-[var(--gn-border)] pt-2">
                <DetailRow label="ID" value={<span className="font-mono text-[10px]">{String(source.id)}</span>} />
                <DetailRow label="Created" value={formatDateTime(source.created_at as string)} />
                <DetailRow label="Updated" value={formatDateTime(source.updated_at as string)} />
              </dl>
            ) : null}
          </div>
        </StickySummary>
      </div>

      <StickyActionBar dirty={dirty}>
        <Button variant="secondary" size="sm" onClick={() => router.push(`/admin/${resourceKey}`)}>
          Cancel
        </Button>
        <Button size="sm" onClick={() => save.mutate()} loading={save.isPending}>
          {mode === "new" ? "Save" : "Save changes"}
        </Button>
      </StickyActionBar>
    </div>
  );
}

export function ResourceFormPage({ resourceKey, mode }: { resourceKey: string; mode: "new" | "edit" }) {
  return (
    <Suspense fallback={<PageSkeleton rows={2} />}>
      <ResourceFormInner resourceKey={resourceKey} mode={mode} />
    </Suspense>
  );
}

/* -------------------------------------------------------------------------- */
/* Detail                                                                     */
/* -------------------------------------------------------------------------- */

function ResourceDetailInner({ resourceKey }: { resourceKey: string }) {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const qc = useQueryClient();
  const resource = getAdminResource(resourceKey);
  const id = params?.id ?? "";
  const [confirmName, setConfirmName] = useState("");

  const { data: record, isLoading, isError, error, refetch } = useQuery<Row>({
    queryKey: ["admin-resource", resourceKey, "record", id],
    queryFn: () => fetchRecord(resourceKey, id),
    enabled: Boolean(resource && id),
  });

  const remove = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/admin/resources/${resourceKey}?id=${encodeURIComponent(id)}`, { method: "DELETE" });
      const json = await res.json();
      if (!json.success) throw new Error(json.error?.message || "Could not delete record");
      return json.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-resource", resourceKey] });
      toast(`${resource?.singular ?? "Record"} deleted`);
      router.push(`/admin/${resourceKey}`);
    },
    onError: (err: Error) => toast(err.message, "error"),
  });

  if (!resource) return <ErrorState title="Unknown admin resource" description={resourceKey} />;
  if (isLoading) return <PageSkeleton rows={2} />;
  if (isError || !record) {
    return (
      <ErrorState
        title="Couldn't load this record"
        description={error instanceof Error ? error.message : undefined}
        onRetry={() => refetch()}
      />
    );
  }

  const title = recordTitle(resourceKey, record);
  const entries = Object.entries(record).filter(([key]) => !["id", "created_at", "updated_at"].includes(key));
  const storefrontPath =
    resourceKey === "products" && record.slug
      ? `/products/${String(record.slug)}`
      : resourceKey === "categories" && record.slug
        ? `/categories/${String(record.slug)}`
        : resourceKey === "content" && record.slug
          ? `/blog/${String(record.slug)}`
          : null;

  return (
    <div className="space-y-4">
      <PageHeader
        backHref={`/admin/${resourceKey}`}
        backLabel={`Back to ${resource.label.toLowerCase()}`}
        breadcrumbs={[{ label: resource.label, href: `/admin/${resourceKey}` }, { label: title }]}
        title={title}
        status={record.status ? <StatusBadge status={String(record.status)} /> : null}
        description={String(record.slug ?? record.email ?? record.phone ?? "")}
        actions={
          <>
            {storefrontPath ? (
              <LinkButton href={storefrontPath} target="_blank" variant="secondary">
                View on storefront <ArrowUpRight className="h-3.5 w-3.5" />
              </LinkButton>
            ) : null}
            {!resource.readOnly ? (
              <LinkButton href={`/admin/${resourceKey}/${id}/edit`}>
                <Pencil className="h-3.5 w-3.5" /> Edit
              </LinkButton>
            ) : null}
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-4">
          <SectionCard title="Record details" description={`All fields returned from ${resource.table}.`}>
            <dl className="divide-y divide-[var(--gn-border)]">
              {entries.map(([key, value]) => (
                <DetailRow
                  key={key}
                  label={humanize(key)}
                  value={
                    value === null || value === undefined || value === "" ? (
                      <span className="text-[var(--gn-text-muted)]/60">—</span>
                    ) : typeof value === "object" ? (
                      <pre className="max-w-[420px] overflow-x-auto rounded-[8px] bg-[var(--gn-app)] p-2 text-left font-mono text-[10px] leading-4">
                        {JSON.stringify(value, null, 2)}
                      </pre>
                    ) : typeof value === "boolean" ? (
                      <span className={`rounded-full px-2 py-0.5 text-[9.5px] font-medium ${value ? "bg-[var(--gn-positive-bg)] text-[var(--gn-positive-text)]" : "bg-[var(--gn-neutral-bg)] text-[var(--gn-neutral-text)]"}`}>
                        {value ? "Yes" : "No"}
                      </span>
                    ) : key.endsWith("_at") ? (
                      formatDateTime(String(value))
                    ) : CURRENCY_FIELDS.includes(key) ? (
                      <span className="tabular-nums">{formatINR(value as number)}</span>
                    ) : (
                      String(value)
                    )
                  }
                />
              ))}
            </dl>
          </SectionCard>

          {!resource.readOnly && resource.canDelete !== false ? (
            <DangerZone
              title="Delete this record"
              description={`Type "${title}" to confirm. This action cannot be undone.`
            }
            >
              <div className="flex flex-wrap items-center gap-2">
                <TextInput
                  value={confirmName}
                  onChange={(event) => setConfirmName(event.target.value)}
                  placeholder={title}
                  aria-label="Type the record name to confirm deletion"
                  className="max-w-[260px]"
                />
                <Button
                  variant="dangerSolid"
                  disabled={confirmName !== title}
                  onClick={() => remove.mutate()}
                  loading={remove.isPending}
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete permanently
                </Button>
              </div>
            </DangerZone>
          ) : null}
        </div>

        <StickySummary title="Overview">
          <dl>
            <DetailRow label="Record ID" value={<span className="font-mono text-[10px]">{String(record.id)}</span>} />
            <DetailRow label="Created" value={formatDateTime(record.created_at as string)} />
            <DetailRow label="Updated" value={formatDateTime(record.updated_at as string)} />
          </dl>
          <div className="mt-3 flex flex-col gap-1.5 border-t border-[var(--gn-border)] pt-3">
            {!resource.readOnly ? (
              <LinkButton href={`/admin/${resourceKey}/${id}/edit`} variant="secondary" size="sm">
                <Pencil className="h-3 w-3" /> Edit record
              </LinkButton>
            ) : null}
            <LinkButton href={`/admin/${resourceKey}`} variant="ghost" size="sm">
              <ArrowLeft className="h-3 w-3" /> Back to list
            </LinkButton>
          </div>
        </StickySummary>
      </div>
    </div>
  );
}

export function ResourceDetailPage({ resourceKey }: { resourceKey: string }) {
  return (
    <Suspense fallback={<PageSkeleton rows={2} />}>
      <ResourceDetailInner resourceKey={resourceKey} />
    </Suspense>
  );
}

/* -------------------------------------------------------------------------- */
/* Small helpers used by bespoke pages                                         */
/* -------------------------------------------------------------------------- */

export function ResourceBadgeList({ values }: { values: string[] }) {
  return (
    <span className="flex flex-wrap gap-1">
      {values.map((value) => (
        <span key={value} className="rounded-full bg-[var(--gn-mint)] px-2 py-0.5 text-[9.5px] font-medium text-[var(--gn-primary)]">
          {value}
        </span>
      ))}
    </span>
  );
}

export function ResourceCount({ value }: { value: number }) {
  return <CountPill count={value} />;
}

export function ResourceToolbarIcon({ view }: { view: "table" | "grid" }) {
  return view === "table" ? <Rows3 className="h-3.5 w-3.5" /> : <LayoutGrid className="h-3.5 w-3.5" />;
}
