"use client";

import { Suspense, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  Boxes,
  Check,
  Loader2,
  PackageMinus,
  Plus,
  Search,
  Skull,
  TrendingDown,
} from "lucide-react";
import { formatINR } from "@/lib/utils";
import {
  Button,
  Card,
  DataTable,
  DetailRow,
  ErrorState,
  Field,
  FilterBar,
  FilterSelect,
  FormCard,
  LinkButton,
  PageHeader,
  PageSkeleton,
  Pagination,
  SectionCard,
  Select,
  StatCard,
  StatGrid,
  Tabs,
  TextArea,
  TextInput,
  formatDate,
  formatDateTime,
  toast,
  useDebouncedSearch,
  useUrlState,
  type TableColumn,
} from "@/components/admin/kit";

interface InventoryRow {
  id: string;
  product_id: string;
  available: number;
  reserved: number;
  low_stock_threshold: number;
  updated_at: string;
  product?: { name: string; category?: { name: string } | null } | null;
}

interface Variant {
  id: string;
  name: string;
  sku: string;
  stock: number;
  regular_price: number;
  is_active: boolean;
}

interface Movement {
  id: string;
  product_id: string;
  movement_type: string;
  quantity_change: number;
  note: string | null;
  changed_by: string | null;
  created_at: string;
}

interface Batch {
  id: string;
  product_id: string;
  batch_number: string | null;
  quantity: number;
  available: number;
  unit_cost: number | null;
  received_at: string;
}

async function resourceFetch<T = Record<string, unknown>>(key: string, query = ""): Promise<T[]> {
  const res = await fetch(`/api/admin/resources/${key}${query}`);
  const json = await res.json();
  if (!json.success) throw new Error(json.error?.message || "Failed to load data");
  return json.data as T[];
}

function useInventory() {
  return useQuery<InventoryRow[]>({
    queryKey: ["admin-resource", "inventory"],
    queryFn: () => resourceFetch<InventoryRow>("inventory"),
    refetchInterval: 20000,
  });
}

function useAdjust() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      productId: string;
      variantId?: string | null;
      mode: "add" | "remove" | "set";
      quantity: number;
      reason: string;
      note?: string;
    }) => {
      const res = await fetch("/api/admin/inventory/adjust", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error?.message || "Could not adjust stock");
      return json.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-resource", "inventory"] });
      qc.invalidateQueries({ queryKey: ["admin-resource", "stock-movements"] });
      qc.invalidateQueries({ queryKey: ["admin-dashboard"] });
      toast("Stock updated");
    },
    onError: (err: Error) => toast(err.message, "error"),
  });
}

function InlineStock({ row }: { row: InventoryRow }) {
  const [value, setValue] = useState(String(row.available));
  const [editing, setEditing] = useState(false);
  const adjust = useAdjust();
  const dirty = Number(value) !== row.available;

  const commit = () => {
    if (!dirty || Number.isNaN(Number(value)) || Number(value) < 0) {
      setEditing(false);
      setValue(String(row.available));
      return;
    }
    adjust.mutate(
      { productId: row.product_id, mode: "set", quantity: Number(value), reason: "ADJUSTMENT", note: "Inline stock edit" },
      { onSettled: () => setEditing(false) }
    );
  };

  return (
    <span className="inline-flex items-center gap-1" onClick={(event) => event.stopPropagation()}>
      <input
        type="number"
        min={0}
        value={value}
        onFocus={() => setEditing(true)}
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") commit();
          if (event.key === "Escape") {
            setValue(String(row.available));
            setEditing(false);
          }
        }}
        aria-label={`Available stock for ${row.product?.name ?? "product"}`}
        className={`h-7 w-[64px] rounded-[8px] border px-2 text-center text-[11.5px] font-semibold tabular-nums outline-none transition ${
          editing || dirty
            ? "border-[var(--gn-primary)] bg-white dark:bg-[var(--gn-surface)]"
            : "border-transparent bg-transparent hover:border-[var(--gn-border)]"
        }`}
      />
      {adjust.isPending ? (
        <Loader2 className="h-3 w-3 animate-spin text-[var(--gn-text-muted)]" />
      ) : dirty ? (
        <button type="button" onClick={commit} aria-label="Save stock" className="rounded-full bg-[var(--gn-mint)] p-1 text-[var(--gn-primary)]">
          <Check className="h-3 w-3" />
        </button>
      ) : null}
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/* Stock list                                                                 */
/* -------------------------------------------------------------------------- */

function InventoryListInner() {
  const router = useRouter();
  const { get, set } = useUrlState();
  const tab = get("tab", "ALL");
  const category = get("category", "ALL");
  const { input: search, setInput: setSearch } = useDebouncedSearch("q", 150);
  const page = Math.max(1, Number(get("page", "1")));
  const pageSize = Math.max(10, Number(get("size", "20")));
  const { data: rows = [], isLoading, isError, error, refetch } = useInventory();

  const categories = useMemo(
    () => [...new Set(rows.map((row) => row.product?.category?.name).filter(Boolean))] as string[],
    [rows]
  );

  const filtered = useMemo(
    () =>
      rows.filter((row) => {
        const available = Number(row.available ?? 0);
        const threshold = Number(row.low_stock_threshold ?? 0);
        if (tab === "LOW" && !(available > 0 && available <= threshold)) return false;
        if (tab === "OUT" && available > 0) return false;
        if (category !== "ALL" && row.product?.category?.name !== category) return false;
        if (search && !String(row.product?.name ?? "").toLowerCase().includes(search.toLowerCase())) return false;
        return true;
      }),
    [rows, tab, category, search]
  );

  const stats = useMemo(() => {
    const low = rows.filter((row) => Number(row.available) > 0 && Number(row.available) <= Number(row.low_stock_threshold)).length;
    const out = rows.filter((row) => Number(row.available) === 0).length;
    const units = rows.reduce((sum, row) => sum + Number(row.available || 0), 0);
    return { low, out, units };
  }, [rows]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, pageCount);
  const paged = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const columns: TableColumn<InventoryRow>[] = [
    {
      key: "product",
      label: "Product",
      sortable: true,
      render: (row) => (
        <span className="flex items-center gap-2">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] bg-[var(--gn-mint)] text-[var(--gn-primary)]">
            <Boxes className="h-3.5 w-3.5" />
          </span>
          <span className="min-w-0">
            <span className="block max-w-[200px] truncate font-medium text-[var(--gn-text)]">{row.product?.name ?? row.product_id}</span>
            <span className="block text-[9.5px] text-[var(--gn-text-muted)]">{row.product?.category?.name ?? "Uncategorised"}</span>
          </span>
        </span>
      ),
    },
    { key: "available", label: "Available", sortable: true, render: (row) => <InlineStock row={row} /> },
    { key: "reserved", label: "Reserved", render: (row) => <span className="tabular-nums text-[11px] text-[var(--gn-text-muted)]">{row.reserved}</span> },
    { key: "low_stock_threshold", label: "Low at", render: (row) => <span className="tabular-nums text-[11px] text-[var(--gn-text-muted)]">{row.low_stock_threshold}</span> },
    {
      key: "health",
      label: "Stock health",
      render: (row) => {
        const available = Number(row.available);
        const threshold = Number(row.low_stock_threshold);
        const tone = available === 0 ? "pink" : available <= threshold ? "amber" : "mint";
        const label = available === 0 ? "Out of stock" : available <= threshold ? "Low stock" : "Healthy";
        const styles = {
          pink: "bg-[var(--gn-negative-bg)] text-[var(--gn-negative-text)]",
          amber: "bg-amber-50 text-amber-700 dark:bg-amber-950/30 dark:text-amber-300",
          mint: "bg-[var(--gn-positive-bg)] text-[var(--gn-positive-text)]",
        } as const;
        return <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9.5px] font-medium ${styles[tone]}`}><span className="h-1.5 w-1.5 rounded-full bg-current" />{label}</span>;
      },
    },
    { key: "updated_at", label: "Updated", render: (row) => <span className="whitespace-nowrap text-[10.5px] text-[var(--gn-text-muted)]">{formatDate(row.updated_at)}</span> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Inventory"
        description="Stock levels across every product, with inline adjustments."
        actions={
          <>
            <LinkButton href="/admin/inventory/movements" variant="secondary">Movement history</LinkButton>
            <LinkButton href="/admin/inventory/batches/new"><Plus className="h-3.5 w-3.5" /> Receive stock</LinkButton>
          </>
        }
      />

      <StatGrid>
        <StatCard label="Stock records" value={rows.length} icon={Boxes} tone="mint" />
        <StatCard label="Units available" value={stats.units} icon={Check} tone="green" />
        <StatCard label="Low stock" value={stats.low} hint="At or below threshold" icon={TrendingDown} tone="amber" />
        <StatCard label="Out of stock" value={stats.out} hint="Needs restock" icon={AlertTriangle} tone="pink" />
      </StatGrid>

      <Tabs
        tabs={[
          { value: "ALL", label: "All", count: rows.length },
          { value: "LOW", label: "Low stock", count: stats.low },
          { value: "OUT", label: "Out of stock", count: stats.out },
        ]}
      />

      <FilterBar
        searchPlaceholder="Search products..."
        activeCount={[search, tab !== "ALL" ? tab : "", category !== "ALL" ? category : ""].filter(Boolean).length}
        onClear={() => { setSearch(""); set({ tab: null, category: null, page: null }, []); }}
      >
        <FilterSelect param="category" label="Category" options={[{ value: "ALL", label: "All categories" }, ...categories.map((name) => ({ value: name, label: name }))]} />
      </FilterBar>

      <DataTable
        rows={paged}
        columns={columns}
        getId={(row) => row.id}
        isLoading={isLoading}
        isError={isError}
        error={error}
        onRetry={() => refetch()}
        onRowClick={(row) => router.push(`/admin/inventory/${row.product_id}`)}
        emptyTitle="No stock records match this view"
        emptyDescription="Stock records are created automatically when products are added."
        emptyIcon={Boxes}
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
    </div>
  );
}

export function InventoryListPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <InventoryListInner />
    </Suspense>
  );
}

/* -------------------------------------------------------------------------- */
/* Stock detail                                                               */
/* -------------------------------------------------------------------------- */

function InventoryDetailInner() {
  const params = useParams<{ productId: string }>();
  const productId = params?.productId ?? "";
  const { data: rows = [], isLoading, isError, error, refetch } = useInventory();
  const stock = rows.find((row) => row.product_id === productId);
  const adjust = useAdjust();
  const [form, setForm] = useState({ mode: "add" as "add" | "remove" | "set", quantity: "1", reason: "ADJUSTMENT", note: "" });

  const { data: variants = [] } = useQuery<Variant[]>({
    queryKey: ["admin-resource", "product-variants", productId],
    queryFn: () => resourceFetch<Variant>("product-variants", `?field=product_id&value=${encodeURIComponent(productId)}`),
    enabled: Boolean(productId),
  });
  const { data: movements = [] } = useQuery<Movement[]>({
    queryKey: ["admin-resource", "stock-movements", productId],
    queryFn: () => resourceFetch<Movement>("stock-movements", `?field=product_id&value=${encodeURIComponent(productId)}`),
    enabled: Boolean(productId),
  });
  const { data: batches = [] } = useQuery<Batch[]>({
    queryKey: ["admin-resource", "inventory-batches", productId],
    queryFn: () => resourceFetch<Batch>("inventory-batches", `?field=product_id&value=${encodeURIComponent(productId)}`),
    enabled: Boolean(productId),
  });

  if (isLoading) return <PageSkeleton rows={3} />;
  if (isError) return <ErrorState title="Couldn't load stock" description={error instanceof Error ? error.message : undefined} onRetry={() => refetch()} />;
  if (!stock) return <ErrorState title="No stock record for this product" description="Add the product to inventory first." />;

  const quantity = Number(form.quantity || 0);
  const preview = form.mode === "set" ? quantity : form.mode === "add" ? Number(stock.available) + quantity : Number(stock.available) - quantity;

  return (
    <div className="space-y-4">
      <PageHeader
        backHref="/admin/inventory"
        backLabel="Back to inventory"
        breadcrumbs={[{ label: "Inventory", href: "/admin/inventory" }, { label: stock.product?.name ?? productId }]}
        title={stock.product?.name ?? "Stock detail"}
        description={`${stock.product?.category?.name ?? "Uncategorised"} · product ${productId}`}
        actions={<LinkButton href="/admin/inventory/movements" variant="secondary">Movement history</LinkButton>}
      />

      <StatGrid>
        <StatCard label="Available" value={stock.available} icon={Boxes} tone="mint" />
        <StatCard label="Reserved" value={stock.reserved} icon={PackageMinus} tone="amber" />
        <StatCard label="Low stock at" value={stock.low_stock_threshold} icon={AlertTriangle} tone="pink" />
        <StatCard label="Variants" value={variants.length} icon={Check} tone="green" />
      </StatGrid>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-4">
          <SectionCard title="Stock by variant" description="Variant stock is adjusted together with the product total.">
            {variants.length === 0 ? (
              <p className="text-[11.5px] text-[var(--gn-text-muted)]">This product has no variants; stock is tracked at product level.</p>
            ) : (
              <ul className="divide-y divide-[var(--gn-border)]">
                {variants.map((variant) => (
                  <li key={variant.id} className="flex items-center justify-between gap-2 py-2 text-[11.5px]">
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{variant.name}</span>
                      <span className="block text-[9.5px] text-[var(--gn-text-muted)]">{variant.sku}</span>
                    </span>
                    <span className="flex items-center gap-3">
                      <span className="tabular-nums text-[var(--gn-text-muted)]">{formatINR(variant.regular_price)}</span>
                      <span className={`min-w-[36px] rounded-full px-2 py-0.5 text-center text-[10px] font-semibold tabular-nums ${variant.stock > 0 ? "bg-[var(--gn-mint)] text-[var(--gn-primary)]" : "bg-[var(--gn-negative-bg)] text-[var(--gn-negative-text)]"}`}>{variant.stock}</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>

          <FormCard title="Adjust stock" description="Every adjustment is recorded in the movement history.">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Action">
                <Select value={form.mode} onChange={(event) => setForm({ ...form, mode: event.target.value as typeof form.mode })}>
                  <option value="add">Add stock</option>
                  <option value="remove">Remove stock</option>
                  <option value="set">Set exact quantity</option>
                </Select>
              </Field>
              <Field label="Quantity" required>
                <TextInput type="number" min={0} value={form.quantity} onChange={(event) => setForm({ ...form, quantity: event.target.value })} />
              </Field>
              <Field label="Reason">
                <Select value={form.reason} onChange={(event) => setForm({ ...form, reason: event.target.value })}>
                  {["ADJUSTMENT", "PURCHASE", "RETURN", "DAMAGED", "CORRECTION"].map((reason) => <option key={reason} value={reason}>{reason.toLowerCase()}</option>)}
                </Select>
              </Field>
              <Field label="Note" className="sm:col-span-2">
                <TextArea rows={2} value={form.note} onChange={(event) => setForm({ ...form, note: event.target.value })} placeholder="Why is stock changing?" />
              </Field>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--gn-border)] pt-3">
              <p className="text-[11px] text-[var(--gn-text-muted)]">
                New available: <span className={`font-bold tabular-nums ${preview < 0 ? "text-[var(--gn-negative-text)]" : "text-[var(--gn-text)]"}`}>{preview < 0 ? "invalid" : preview}</span>
              </p>
              <Button
                size="sm"
                disabled={preview < 0 || quantity <= 0}
                loading={adjust.isPending}
                onClick={() => {
                  adjust.mutate({ productId, mode: form.mode, quantity, reason: form.reason, note: form.note || undefined });
                  setForm({ ...form, quantity: "1", note: "" });
                }}
              >
                Apply adjustment
              </Button>
            </div>
          </FormCard>

          <SectionCard title="Batches" description="Received stock batches." actions={<LinkButton href={`/admin/inventory/batches/new`} size="sm" variant="secondary"><Plus className="h-3 w-3" /> New batch</LinkButton>}>
            {batches.length === 0 ? (
              <p className="text-[11.5px] text-[var(--gn-text-muted)]">No batches recorded for this product.</p>
            ) : (
              <ul className="divide-y divide-[var(--gn-border)]">
                {batches.map((batch) => (
                  <li key={batch.id} className="flex items-center justify-between gap-2 py-2 text-[11.5px]">
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{batch.batch_number || batch.id.slice(0, 8)}</span>
                      <span className="block text-[9.5px] text-[var(--gn-text-muted)]">Received {formatDate(batch.received_at)}</span>
                    </span>
                    <span className="text-right">
                      <span className="block tabular-nums font-semibold">{batch.available} / {batch.quantity}</span>
                      <span className="block text-[9.5px] text-[var(--gn-text-muted)]">{batch.unit_cost ? formatINR(batch.unit_cost) : "—"}</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>

          <SectionCard title="Movement history" description="Latest changes for this product.">
            {movements.length === 0 ? (
              <p className="text-[11.5px] text-[var(--gn-text-muted)]">No movements recorded yet.</p>
            ) : (
              <ul className="divide-y divide-[var(--gn-border)]">
                {movements.slice(0, 12).map((movement) => (
                  <li key={movement.id} className="flex items-center justify-between gap-2 py-2 text-[11px]">
                    <span className="min-w-0">
                      <span className="block font-medium text-[var(--gn-text)]">{movement.movement_type}</span>
                      <span className="block truncate text-[9.5px] text-[var(--gn-text-muted)]">{movement.note || "No note"} · {formatDateTime(movement.created_at)}</span>
                    </span>
                    <span className={`shrink-0 tabular-nums font-semibold ${movement.quantity_change >= 0 ? "text-[var(--gn-positive-text)]" : "text-[var(--gn-negative-text)]"}`}>
                      {movement.quantity_change > 0 ? "+" : ""}{movement.quantity_change}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>
        </div>

        <div className="space-y-4 xl:sticky xl:top-4 xl:self-start">
          <SectionCard title="Summary">
            <dl>
              <DetailRow label="Available" value={stock.available} />
              <DetailRow label="Reserved" value={stock.reserved} />
              <DetailRow label="Low stock at" value={stock.low_stock_threshold} />
              <DetailRow label="Updated" value={formatDateTime(stock.updated_at)} />
            </dl>
          </SectionCard>
          <Card>
            <p className="flex items-start gap-2 text-[10.5px] leading-5 text-[var(--gn-text-muted)]">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> Removing stock lowers the product total immediately and is visible on the storefront.
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}

export function InventoryDetailPage() {
  return (
    <Suspense fallback={<PageSkeleton rows={3} />}>
      <InventoryDetailInner />
    </Suspense>
  );
}

/* -------------------------------------------------------------------------- */
/* Damaged stock                                                              */
/* -------------------------------------------------------------------------- */

function DamagedListInner() {
  const { data: movements = [], isLoading, isError, error, refetch } = useQuery<Movement[]>({
    queryKey: ["admin-resource", "stock-movements", "damaged"],
    queryFn: () => resourceFetch<Movement>("stock-movements"),
  });
  const damaged = movements.filter((movement) => movement.movement_type === "DAMAGED");

  const columns: TableColumn<Movement>[] = [
    { key: "product", label: "Product", render: (row) => <span className="font-mono text-[10.5px]">{row.product_id}</span> },
    { key: "quantity", label: "Quantity", render: (row) => <span className="font-semibold tabular-nums text-[var(--gn-negative-text)]">{row.quantity_change}</span> },
    { key: "note", label: "Reason", render: (row) => <span className="block max-w-[320px] truncate text-[11px] text-[var(--gn-text-muted)]">{row.note || "—"}</span> },
    { key: "changed_by", label: "Recorded by", render: (row) => <span className="text-[10.5px] text-[var(--gn-text-muted)]">{row.changed_by || "SYSTEM"}</span> },
    { key: "created_at", label: "Date", render: (row) => <span className="whitespace-nowrap text-[10.5px] text-[var(--gn-text-muted)]">{formatDateTime(row.created_at)}</span> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Damaged stock"
        description="Plants and products removed from sale because they were damaged."
        actions={<LinkButton href="/admin/inventory/damaged/new"><Plus className="h-3.5 w-3.5" /> Record damage</LinkButton>}
      />
      <StatGrid>
        <StatCard label="Damaged entries" value={damaged.length} icon={Skull} tone="pink" />
        <StatCard label="Units removed" value={Math.abs(damaged.reduce((sum, row) => sum + Number(row.quantity_change), 0))} icon={PackageMinus} tone="amber" />
      </StatGrid>
      <DataTable
        rows={damaged}
        columns={columns}
        getId={(row) => row.id}
        isLoading={isLoading}
        isError={isError}
        error={error}
        onRetry={() => refetch()}
        emptyTitle="No damaged stock recorded"
        emptyDescription="Record damage when plants arrive broken or die in storage."
        emptyIcon={Skull}
        rowActions={(row) => <LinkButton href={`/admin/inventory/${row.product_id}`} size="sm" variant="secondary">Stock</LinkButton>}
      />
    </div>
  );
}

export function DamagedStockListPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <DamagedListInner />
    </Suspense>
  );
}

function DamagedNewInner() {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [form, setForm] = useState({ productId: "", batchId: "", quantity: "1", reason: "Broken pot", photo: "", note: "" });
  const adjust = useAdjust();

  const { data: products = [] } = useQuery<Record<string, unknown>[]>({
    queryKey: ["admin-resource", "products", "damage-picker", search],
    queryFn: () => resourceFetch("products", `?search=${encodeURIComponent(search)}`),
  });
  const { data: batches = [] } = useQuery<Batch[]>({
    queryKey: ["admin-resource", "inventory-batches", "damage", form.productId],
    queryFn: () => resourceFetch<Batch>("inventory-batches", `?field=product_id&value=${encodeURIComponent(form.productId)}`),
    enabled: Boolean(form.productId),
  });

  const productName = String(products.find((product) => String(product.id) === form.productId)?.name ?? "");

  return (
    <div className="space-y-4">
      <PageHeader
        backHref="/admin/inventory/damaged"
        backLabel="Back to damaged stock"
        breadcrumbs={[{ label: "Inventory", href: "/admin/inventory" }, { label: "Damaged stock", href: "/admin/inventory/damaged" }, { label: "Record" }]}
        title="Record damaged stock"
        description="Removes the quantity from available stock and writes a DAMAGED movement."
      />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <FormCard title="Damage details">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Find product" className="sm:col-span-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--gn-text-muted)]" />
                <TextInput value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search by product name..." className="pl-8" />
              </div>
            </Field>
            <Field label="Product" required className="sm:col-span-2">
              <Select value={form.productId} onChange={(event) => setForm({ ...form, productId: event.target.value, batchId: "" })}>
                <option value="">Select a product...</option>
                {products.map((product) => <option key={String(product.id)} value={String(product.id)}>{String(product.name)}</option>)}
              </Select>
            </Field>
            <Field label="Batch (optional)">
              <Select value={form.batchId} onChange={(event) => setForm({ ...form, batchId: event.target.value })}>
                <option value="">No batch</option>
                {batches.map((batch) => <option key={batch.id} value={batch.id}>{batch.batch_number || batch.id.slice(0, 8)} · {batch.available} left</option>)}
              </Select>
            </Field>
            <Field label="Quantity" required>
              <TextInput type="number" min={1} value={form.quantity} onChange={(event) => setForm({ ...form, quantity: event.target.value })} />
            </Field>
            <Field label="Reason">
              <Select value={form.reason} onChange={(event) => setForm({ ...form, reason: event.target.value })}>
                {["Broken pot", "Damaged in transit", "Plant died", "Pest damage", "Other"].map((reason) => <option key={reason} value={reason}>{reason}</option>)}
              </Select>
            </Field>
            <Field label="Photo URL (optional)">
              <TextInput value={form.photo} onChange={(event) => setForm({ ...form, photo: event.target.value })} placeholder="https://..." />
            </Field>
            <Field label="Note" className="sm:col-span-2">
              <TextArea rows={2} value={form.note} onChange={(event) => setForm({ ...form, note: event.target.value })} />
            </Field>
          </div>
        </FormCard>
        <div className="xl:sticky xl:top-4 xl:self-start">
          <SectionCard title="Summary">
            <dl>
              <DetailRow label="Product" value={productName || "Not selected"} />
              <DetailRow label="Quantity" value={form.quantity} />
              <DetailRow label="Reason" value={form.reason} />
            </dl>
            <div className="mt-3 space-y-2 border-t border-[var(--gn-border)] pt-3">
              <Button
                className="w-full"
                disabled={!form.productId || Number(form.quantity) < 1}
                loading={adjust.isPending}
                onClick={() => {
                  const note = [form.reason, form.note, form.batchId ? `batch ${form.batchId}` : "", form.photo ? `photo ${form.photo}` : ""].filter(Boolean).join(" · ");
                  adjust.mutate(
                    { productId: form.productId, mode: "remove", quantity: Number(form.quantity), reason: "DAMAGED", note },
                    { onSuccess: () => router.push("/admin/inventory/damaged") }
                  );
                }}
              >
                <PackageMinus className="h-3.5 w-3.5" /> Record damage
              </Button>
              <Button variant="secondary" className="w-full" onClick={() => router.push("/admin/inventory/damaged")}>Cancel</Button>
            </div>
          </SectionCard>
        </div>
      </div>
    </div>
  );
}

export function DamagedStockNewPage() {
  return (
    <Suspense fallback={<PageSkeleton rows={2} />}>
      <DamagedNewInner />
    </Suspense>
  );
}
