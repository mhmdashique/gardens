"use client";

import { Suspense, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery } from "@tanstack/react-query";
import { CheckCircle2, MapPin, Upload } from "lucide-react";
import {
  Button,
  ErrorState,
  Field,
  FormCard,
  LinkButton,
  PageHeader,
  PageSkeleton,
  SectionCard,
  Select,
  TextArea,
  Toggle,
  toast,
} from "@/components/admin/kit";

interface Zone {
  id: string;
  name: string;
}

function BulkImportInner() {
  const router = useRouter();
  const [zoneId, setZoneId] = useState("");
  const [raw, setRaw] = useState("");
  const [codEligible, setCodEligible] = useState(true);
  const [isActive, setIsActive] = useState(true);
  const [results, setResults] = useState<{ created: number; failed: string[] } | null>(null);

  const { data: zones = [], isLoading, isError, refetch } = useQuery<Zone[]>({
    queryKey: ["admin-resource", "shipping-zones", "options"],
    queryFn: async () => {
      const res = await fetch("/api/admin/resources/shipping-zones");
      const json = await res.json();
      if (!json.success) throw new Error(json.error?.message || "Could not load zones");
      return json.data;
    },
  });

  const parsed = useMemo(() => {
    const values = raw
      .split(/[\s,;]+/)
      .map((value) => value.trim())
      .filter(Boolean);
    const unique = [...new Set(values)];
    const valid = unique.filter((value) => /^\d{4,8}$/.test(value));
    const invalid = unique.filter((value) => !/^\d{4,8}$/.test(value));
    return { valid, invalid };
  }, [raw]);

  const importCodes = useMutation({
    mutationFn: async () => {
      if (!zoneId) throw new Error("Choose a shipping zone");
      if (parsed.valid.length === 0) throw new Error("Add at least one valid pincode");
      const failed: string[] = [];
      let created = 0;
      for (const pincode of parsed.valid) {
        const res = await fetch("/api/admin/resources/shipping-pincodes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            pincode,
            zone_id: zoneId,
            is_active: isActive,
            cod_eligible: codEligible,
          }),
        });
        const json = await res.json();
        if (json.success) created += 1;
        else failed.push(`${pincode}: ${json.error?.message || "failed"}`);
      }
      return { created, failed };
    },
    onSuccess: (data) => {
      setResults(data);
      if (data.failed.length === 0) toast(`${data.created} pincodes imported`);
      else toast(`${data.created} imported, ${data.failed.length} failed`, "error");
    },
    onError: (err: Error) => toast(err.message, "error"),
  });

  if (isLoading) return <PageSkeleton rows={2} />;
  if (isError) return <ErrorState title="Couldn't load shipping zones" onRetry={() => refetch()} />;

  return (
    <div className="space-y-4">
      <PageHeader
        backHref="/admin/settings/shipping/pincodes"
        backLabel="Back to pincodes"
        breadcrumbs={[
          { label: "Settings", href: "/admin/settings" },
          { label: "Shipping", href: "/admin/settings/shipping" },
          { label: "Pincodes", href: "/admin/settings/shipping/pincodes" },
          { label: "Bulk import" },
        ]}
        title="Bulk import pincodes"
        description="Paste a list of pincodes and assign them to a shipping zone."
      />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <FormCard title="Pincodes">
          <Field label="Shipping zone" required>
            <Select value={zoneId} onChange={(event) => setZoneId(event.target.value)}>
              <option value="">Select a zone...</option>
              {zones.map((zone) => (
                <option key={zone.id} value={zone.id}>{zone.name}</option>
              ))}
            </Select>
          </Field>
          <Field
            label="Pincodes"
            hint="Separate with commas, spaces or new lines. Duplicates are removed automatically."
            error={parsed.invalid.length > 0 ? `Ignoring ${parsed.invalid.length} invalid value(s): ${parsed.invalid.slice(0, 4).join(", ")}` : undefined}
          >
            <TextArea rows={8} value={raw} onChange={(event) => setRaw(event.target.value)} placeholder={"560001\n560002\n560034"} className="font-mono text-[11px]" />
          </Field>
          <Toggle checked={isActive} onChange={setIsActive} label="Active for delivery" />
          <Toggle checked={codEligible} onChange={setCodEligible} label="Cash on delivery eligible" />
        </FormCard>

        <div className="space-y-4 xl:sticky xl:top-4 xl:self-start">
          <SectionCard title="Import summary">
            <dl className="space-y-1.5 text-[11.5px]">
              <div className="flex justify-between"><dt className="text-[var(--gn-text-muted)]">Valid pincodes</dt><dd className="font-semibold tabular-nums">{parsed.valid.length}</dd></div>
              <div className="flex justify-between"><dt className="text-[var(--gn-text-muted)]">Invalid values</dt><dd className="font-semibold tabular-nums">{parsed.invalid.length}</dd></div>
              <div className="flex justify-between"><dt className="text-[var(--gn-text-muted)]">Zone</dt><dd className="font-semibold">{zones.find((zone) => zone.id === zoneId)?.name ?? "Not selected"}</dd></div>
            </dl>
            <div className="mt-3 space-y-2 border-t border-[var(--gn-border)] pt-3">
              <Button className="w-full" onClick={() => importCodes.mutate()} disabled={!zoneId || parsed.valid.length === 0} loading={importCodes.isPending}>
                <Upload className="h-3.5 w-3.5" /> Import {parsed.valid.length || ""} pincodes
              </Button>
              <Button variant="secondary" className="w-full" onClick={() => router.push("/admin/settings/shipping/pincodes")}>Cancel</Button>
            </div>
          </SectionCard>

          {results ? (
            <SectionCard title="Result">
              <p className="flex items-center gap-1.5 text-[11.5px] font-semibold text-[var(--gn-positive-text)]">
                <CheckCircle2 className="h-4 w-4" /> {results.created} created
              </p>
              {results.failed.length > 0 ? (
                <ul className="mt-2 max-h-[200px] space-y-1 overflow-y-auto text-[10px] text-[var(--gn-negative-text)]">
                  {results.failed.map((line) => <li key={line}>{line}</li>)}
                </ul>
              ) : null}
              <LinkButton href="/admin/settings/shipping/pincodes" variant="secondary" size="sm" className="mt-2 w-full">
                <MapPin className="h-3 w-3" /> View pincodes
              </LinkButton>
            </SectionCard>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export function BulkPincodeImportPage() {
  return (
    <Suspense fallback={<PageSkeleton rows={2} />}>
      <BulkImportInner />
    </Suspense>
  );
}
