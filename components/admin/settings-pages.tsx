"use client";

import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  Bell,
  BookOpen,
  Building2,
  ChevronRight,
  CreditCard,
  Globe,
  KeyRound,
  LifeBuoy,
  Mail,
  MapPin,
  Palette,
  Percent,
  Save,
  Settings2,
  ShieldCheck,
  Truck,
  Users,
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
  Select,
  TextArea,
  TextInput,
  Toggle,
  toast,
} from "@/components/admin/kit";

/* -------------------------------------------------------------------------- */
/* Navigation                                                                 */
/* -------------------------------------------------------------------------- */

const NAV_GROUPS = [
  {
    label: "Store",
    items: [
      { href: "/admin/settings", label: "Overview", icon: Settings2 },
      { href: "/admin/settings/store", label: "Store information", icon: Building2 },
      { href: "/admin/settings/branding", label: "Branding", icon: Palette },
      { href: "/admin/settings/contact", label: "Contact details", icon: MapPin },
    ],
  },
  {
    label: "Money",
    items: [
      { href: "/admin/settings/tax", label: "Tax & currency", icon: Percent },
      { href: "/admin/settings/payments", label: "Payments", icon: CreditCard },
      { href: "/admin/settings/shipping", label: "Shipping", icon: Truck },
    ],
  },
  {
    label: "Communication",
    items: [
      { href: "/admin/settings/email", label: "Email templates", icon: Mail },
      { href: "/admin/settings/notifications", label: "Notifications", icon: Bell },
      { href: "/admin/settings/support", label: "Support", icon: LifeBuoy },
    ],
  },
  {
    label: "Access",
    items: [
      { href: "/admin/settings/users", label: "Admin users", icon: Users },
      { href: "/admin/settings/roles", label: "Roles & permissions", icon: KeyRound },
      { href: "/admin/settings/security", label: "Security", icon: ShieldCheck },
      { href: "/admin/settings/audit-log", label: "Audit log", icon: BookOpen },
    ],
  },
];

function SettingsNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Settings sections" className="flex gap-1 overflow-x-auto rounded-[16px] bg-[var(--gn-surface)] p-2 shadow-[var(--gn-card-shadow)] xl:sticky xl:top-4 xl:block xl:w-[224px] xl:shrink-0 xl:self-start xl:space-y-3 xl:overflow-visible">
      {NAV_GROUPS.map((group) => (
        <div key={group.label} className="shrink-0 xl:space-y-0.5">
          <p className="hidden px-2.5 pb-1 pt-2 text-[10px] font-medium text-[var(--gn-text-muted)] xl:block">{group.label}</p>
          {group.items.map((item) => {
            const Icon = item.icon;
            const active = item.href === "/admin/settings" ? pathname === item.href : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex h-9 items-center gap-2 whitespace-nowrap rounded-[10px] px-2.5 text-[11.5px] font-medium transition ${
                  active
                    ? "bg-[var(--gn-btn)] text-[var(--gn-btn-text)]"
                    : "text-[var(--gn-text-muted)] hover:bg-[var(--gn-mint)]/60 hover:text-[var(--gn-text)]"
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{item.label}</span>
                {active ? <ChevronRight className="ml-auto hidden h-3 w-3 xl:block" /> : null}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

export function SettingsLayout({
  title,
  description,
  actions,
  children,
  backHref,
  backLabel,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
  backHref?: string;
  backLabel?: string;
}) {
  return (
    <div className="space-y-4">
      <PageHeader title={title} description={description} actions={actions} backHref={backHref} backLabel={backLabel} />
      <div className="flex flex-col gap-4 xl:flex-row">
        <SettingsNav />
        <div className="min-w-0 flex-1 space-y-4">{children}</div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Hub                                                                        */
/* -------------------------------------------------------------------------- */

const HUB_CARDS = [
  { href: "/admin/settings/store", title: "Store information", description: "Name, currency, shipping defaults and support contacts.", icon: Building2 },
  { href: "/admin/settings/branding", title: "Branding", description: "Logo, favicon and the mint/forest colour palette.", icon: Palette },
  { href: "/admin/settings/contact", title: "Contact details", description: "Address, business hours, WhatsApp and map link.", icon: MapPin },
  { href: "/admin/settings/tax", title: "Tax & currency", description: "GST number, tax rate and price display.", icon: Percent },
  { href: "/admin/settings/payments", title: "Payments", description: "Cashfree mode, COD limits and online payment toggles.", icon: CreditCard },
  { href: "/admin/settings/shipping", title: "Shipping", description: "Zones, serviceable pincodes and delivery methods.", icon: Truck },
  { href: "/admin/settings/email", title: "Email templates", description: "Transactional emails sent to customers.", icon: Mail },
  { href: "/admin/settings/notifications", title: "Notifications", description: "Choose which alerts you receive and where.", icon: Bell },
  { href: "/admin/settings/support", title: "Support", description: "Ticket categories, reply targets and auto-reply.", icon: LifeBuoy },
  { href: "/admin/settings/users", title: "Admin users", description: "People with access to the admin workspace.", icon: Users },
  { href: "/admin/settings/roles", title: "Roles & permissions", description: "Module-level permissions for each role.", icon: KeyRound },
  { href: "/admin/settings/security", title: "Security", description: "Sessions, lockout policy and two-factor settings.", icon: ShieldCheck },
  { href: "/admin/settings/audit-log", title: "Audit log", description: "Every privileged action, filterable by admin and entity.", icon: BookOpen },
];

export function SettingsHubPage() {
  return (
    <SettingsLayout title="Settings" description="Store-wide configuration used across the storefront, checkout, and notifications.">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 2xl:grid-cols-3">
        {HUB_CARDS.map((entry) => {
          const Icon = entry.icon;
          return (
            <Link
              key={entry.href}
              href={entry.href}
              className="gn-lift group flex flex-col gap-2 rounded-[16px] bg-[var(--gn-surface)] p-4 shadow-[var(--gn-card-shadow)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gn-accent)]/50"
            >
              <span className="flex items-center justify-between">
                <span className="flex h-9 w-9 items-center justify-center rounded-[11px] bg-[var(--gn-mint)] text-[var(--gn-primary)]">
                  <Icon className="h-4 w-4" />
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-[var(--gn-text-muted)] transition group-hover:translate-x-0.5 group-hover:text-[var(--gn-text)]" />
              </span>
              <span className="text-[13px] font-semibold text-[var(--gn-text)]">{entry.title}</span>
              <span className="text-[10.5px] leading-4 text-[var(--gn-text-muted)]">{entry.description}</span>
            </Link>
          );
        })}
      </div>
    </SettingsLayout>
  );
}

/* -------------------------------------------------------------------------- */
/* JSON-backed settings form                                                  */
/* -------------------------------------------------------------------------- */

interface SettingsField {
  key: string;
  label: string;
  type?: "text" | "email" | "number" | "textarea" | "boolean" | "select" | "color";
  target: "column" | "json";
  options?: Array<{ value: string; label: string }>;
  hint?: string;
  required?: boolean;
}

interface SettingsConfig {
  title: string;
  description: string;
  section: string;
  fields: SettingsField[];
}

const SETTINGS_CONFIG: Record<string, SettingsConfig> = {
  store: {
    title: "Store information",
    description: "The basics every page and receipt uses.",
    section: "store",
    fields: [
      { key: "store_name", label: "Store name", target: "column", required: true },
      { key: "currency", label: "Currency", target: "column", options: [{ value: "INR", label: "Indian rupee (₹)" }] },
      { key: "contact_email", label: "Contact email", type: "email", target: "column" },
      { key: "contact_phone", label: "Contact phone", target: "column" },
      { key: "support_email", label: "Support email", type: "email", target: "column" },
      { key: "support_phone", label: "Support phone", target: "column" },
      { key: "free_shipping_threshold", label: "Free shipping above (₹)", type: "number", target: "column" },
      { key: "default_shipping_charge", label: "Default shipping charge (₹)", type: "number", target: "column" },
    ],
  },
  branding: {
    title: "Branding",
    description: "Logo, favicon and the colours used across the storefront.",
    section: "branding",
    fields: [
      { key: "logo_url", label: "Logo URL", target: "json" },
      { key: "favicon_url", label: "Favicon URL", target: "json" },
      { key: "primary_color", label: "Primary colour", type: "color", target: "json" },
      { key: "accent_color", label: "Accent colour", type: "color", target: "json" },
      { key: "tagline", label: "Tagline", target: "json" },
    ],
  },
  contact: {
    title: "Contact details",
    description: "Shown on the contact page and in email footers.",
    section: "contact",
    fields: [
      { key: "address", label: "Business address", type: "textarea", target: "json" },
      { key: "hours", label: "Business hours", target: "json", hint: "e.g. Mon–Sat, 9am–6pm IST" },
      { key: "whatsapp", label: "WhatsApp number", target: "json" },
      { key: "map_url", label: "Google Maps link", target: "json" },
    ],
  },
  tax: {
    title: "Tax & currency",
    description: "How prices are displayed and taxed at checkout.",
    section: "tax",
    fields: [
      { key: "gst_number", label: "GST number", target: "json" },
      { key: "tax_percent", label: "Tax rate (%)", type: "number", target: "json" },
      { key: "prices_include_tax", label: "Displayed prices include tax", type: "boolean", target: "json" },
      { key: "invoice_prefix", label: "Invoice number prefix", target: "json" },
    ],
  },
  payments: {
    title: "Payments",
    description: "Cashfree and cash-on-delivery behaviour. Secret keys are never shown or stored here.",
    section: "payments",
    fields: [
      { key: "online_payment_enabled", label: "Online payments", type: "boolean", target: "column" },
      { key: "cash_on_delivery_enabled", label: "Cash on delivery", type: "boolean", target: "column" },
      {
        key: "cashfree_mode",
        label: "Cashfree mode",
        target: "json",
        options: [
          { value: "sandbox", label: "Sandbox" },
          { value: "production", label: "Production" },
        ],
      },
      { key: "cod_max_order", label: "COD limit (₹)", type: "number", target: "json" },
      { key: "upi_id", label: "UPI ID (display only)", target: "json" },
    ],
  },
  support: {
    title: "Support",
    description: "Ticket categories, response targets and auto-replies.",
    section: "support",
    fields: [
      { key: "categories", label: "Ticket categories", target: "json", hint: "Comma separated" },
      { key: "first_response_hours", label: "First response target (hours)", type: "number", target: "json" },
      { key: "resolution_hours", label: "Resolution target (hours)", type: "number", target: "json" },
      { key: "auto_reply_enabled", label: "Auto-reply to new tickets", type: "boolean", target: "json" },
      { key: "auto_reply_message", label: "Auto-reply message", type: "textarea", target: "json" },
    ],
  },
  security: {
    title: "Security",
    description: "Session, lockout and two-factor policy.",
    section: "security",
    fields: [
      { key: "session_minutes", label: "Session lifetime (minutes)", type: "number", target: "json" },
      { key: "lockout_attempts", label: "Failed attempts before lockout", type: "number", target: "json" },
      { key: "lockout_minutes", label: "Lockout duration (minutes)", type: "number", target: "json" },
      { key: "require_2fa", label: "Require two-factor for admins", type: "boolean", target: "json" },
      { key: "allow_password_login", label: "Allow password sign-in", type: "boolean", target: "json" },
    ],
  },
};

interface SettingsRow {
  id: string;
  settings?: Record<string, unknown>;
  [key: string]: unknown;
}

function useStoreSettings() {
  return useQuery<SettingsRow | null>({
    queryKey: ["admin-store-settings"],
    queryFn: async () => {
      const res = await fetch("/api/admin/settings");
      const json = await res.json();
      if (!json.success) throw new Error(json.error?.message || "Failed to load settings");
      return json.data;
    },
  });
}

function SettingsFormInner({ section }: { section: string }) {
  const config = SETTINGS_CONFIG[section];
  const qc = useQueryClient();
  const { data, isLoading, isError, error, refetch } = useStoreSettings();
  const [form, setForm] = useState<Record<string, string | boolean>>({});
  const [initialized, setInitialized] = useState(false);

  const stored = useMemo(() => {
    if (!data) return {};
    const values: Record<string, string | boolean> = {};
    for (const field of config.fields) {
      const raw = field.target === "column" ? data[field.key] : (data.settings?.[config.section] as Record<string, unknown> | undefined)?.[field.key];
      if (field.type === "boolean") values[field.key] = Boolean(raw);
      else values[field.key] = raw === null || raw === undefined ? "" : String(raw);
    }
    return values;
  }, [data, config]);

  const value = initialized ? form : stored;

  const save = useMutation({
    mutationFn: async () => {
      if (!data?.id) throw new Error("Store settings are not initialised yet");
      const values: Record<string, unknown> = {};
      const json: Record<string, unknown> = { ...((data.settings?.[config.section] as Record<string, unknown>) ?? {}) };
      for (const field of config.fields) {
        const raw = value[field.key];
        if (field.required && (raw === "" || raw === undefined)) throw new Error(`${field.label} is required`);
        const normalized =
          field.type === "boolean" ? Boolean(raw) : field.type === "number" ? (raw === "" ? null : Number(raw)) : raw === "" ? null : raw;
        if (field.target === "column") values[field.key] = normalized;
        else json[field.key] = normalized;
      }
      if (Object.keys(json).length > 0) values.settings = { ...(data.settings ?? {}), [config.section]: json };
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: data.id, values }),
      });
      const result = await res.json();
      if (!result.success) throw new Error(result.error?.message || "Could not save settings");
      return result.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-store-settings"] });
      setInitialized(false);
      toast("Settings saved");
    },
    onError: (err: Error) => toast(err.message, "error"),
  });

  if (isLoading) return <PageSkeleton rows={2} />;
  if (isError) return <ErrorState title="Couldn't load settings" description={error instanceof Error ? error.message : undefined} onRetry={() => refetch()} />;

  return (
    <SettingsLayout title={config.title} description={config.description}>
      <FormCard title="Details" description="Changes apply immediately after saving.">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {config.fields.map((field) => (
            <Field
              key={field.key}
              label={field.label}
              required={field.required}
              hint={field.hint}
              className={field.type === "textarea" ? "sm:col-span-2" : undefined}
            >
              {field.type === "boolean" ? (
                <Toggle
                  checked={Boolean(value[field.key])}
                  onChange={(checked) => {
                    setInitialized(true);
                    setForm({ ...value, [field.key]: checked });
                  }}
                  label={field.label}
                />
              ) : field.type === "textarea" ? (
                <TextArea rows={3} value={String(value[field.key] ?? "")} onChange={(event) => { setInitialized(true); setForm({ ...value, [field.key]: event.target.value }); }} />
              ) : field.type === "select" ? (
                <Select value={String(value[field.key] ?? "")} onChange={(event) => { setInitialized(true); setForm({ ...value, [field.key]: event.target.value }); }}>
                  <option value="">Select...</option>
                  {(field.options || []).map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                </Select>
              ) : field.type === "color" ? (
                <span className="flex items-center gap-2">
                  <input type="color" value={String(value[field.key] || "#1f4d3b")} onChange={(event) => { setInitialized(true); setForm({ ...value, [field.key]: event.target.value }); }} aria-label={field.label} className="h-9 w-12 rounded-[8px] border border-[var(--gn-border)] bg-transparent" />
                  <TextInput value={String(value[field.key] ?? "")} onChange={(event) => { setInitialized(true); setForm({ ...value, [field.key]: event.target.value }); }} className="flex-1" />
                </span>
              ) : (
                <TextInput
                  type={field.type === "number" ? "number" : field.type === "email" ? "email" : "text"}
                  value={String(value[field.key] ?? "")}
                  onChange={(event) => { setInitialized(true); setForm({ ...value, [field.key]: event.target.value }); }}
                />
              )}
            </Field>
          ))}
        </div>
      </FormCard>
      <div className="sticky bottom-0 z-20 flex items-center justify-between gap-2 rounded-t-[16px] border-t border-[var(--gn-border)] bg-[var(--gn-app)]/95 px-3 py-2.5 backdrop-blur">
        <span className="text-[10.5px] text-[var(--gn-text-muted)]">{initialized ? "Unsaved changes" : "All changes saved"}</span>
        <Button size="sm" onClick={() => save.mutate()} loading={save.isPending}>
          <Save className="h-3.5 w-3.5" /> Save settings
        </Button>
      </div>
    </SettingsLayout>
  );
}

export function SettingsFormPage({ section }: { section: string }) {
  return (
    <Suspense fallback={<PageSkeleton rows={2} />}>
      <SettingsFormInner section={section} />
    </Suspense>
  );
}

/* -------------------------------------------------------------------------- */
/* Shipping hub                                                               */
/* -------------------------------------------------------------------------- */

export function ShippingHubPage() {
  return (
    <SettingsLayout title="Shipping" description="Zones, serviceable pincodes, delivery methods and store defaults.">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {[
          { href: "/admin/settings/shipping/zones", title: "Shipping zones", description: "Regions with base charges and free-shipping thresholds.", icon: Truck },
          { href: "/admin/settings/shipping/pincodes", title: "Serviceable pincodes", description: "Map pincodes to zones and control COD eligibility.", icon: MapPin },
          { href: "/admin/settings/shipping/methods", title: "Shipping methods", description: "Delivery options and charges inside each zone.", icon: Globe },
          { href: "/admin/settings/store", title: "Store defaults", description: "Default shipping charge and free-shipping threshold.", icon: Settings2 },
        ].map((entry) => {
          const Icon = entry.icon;
          return (
            <Link key={entry.href} href={entry.href} className="gn-lift flex items-start gap-3 rounded-[16px] bg-[var(--gn-surface)] p-4 shadow-[var(--gn-card-shadow)]">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] bg-[var(--gn-mint)] text-[var(--gn-primary)]"><Icon className="h-4 w-4" /></span>
              <span className="min-w-0">
                <span className="block text-[12.5px] font-semibold text-[var(--gn-text)]">{entry.title}</span>
                <span className="block text-[10.5px] leading-4 text-[var(--gn-text-muted)]">{entry.description}</span>
              </span>
              <ArrowRight className="ml-auto h-3.5 w-3.5 shrink-0 text-[var(--gn-text-muted)]" />
            </Link>
          );
        })}
      </div>
      <SectionCard title="Bulk pincode import" description="Add many pincodes at once from the pincode list page.">
        <p className="text-[11px] leading-5 text-[var(--gn-text-muted)]">
          Open <Link href="/admin/settings/shipping/pincodes/import" className="font-medium text-[var(--gn-primary)] hover:underline">Bulk import pincodes</Link> to paste a comma-separated list of pincodes for a zone.
        </p>
      </SectionCard>
    </SettingsLayout>
  );
}

/* -------------------------------------------------------------------------- */
/* Email templates                                                            */
/* -------------------------------------------------------------------------- */

const EMAIL_TEMPLATES = [
  { key: "order_confirmation", label: "Order confirmation", description: "Sent when an order is placed." },
  { key: "payment_success", label: "Payment receipt", description: "Sent when a payment is captured." },
  { key: "shipping_update", label: "Shipping update", description: "Sent when an order ships with tracking." },
  { key: "delivered", label: "Delivered", description: "Sent when the order is delivered." },
  { key: "refund", label: "Refund processed", description: "Sent after a refund is issued." },
  { key: "ticket_reply", label: "Support reply", description: "Sent when support replies to a ticket." },
  { key: "contact_reply", label: "Contact reply", description: "Sent when replying to a contact message." },
  { key: "password_reset", label: "Password reset", description: "Sent for admin password resets." },
];

export function EmailTemplatesPage() {
  const { data } = useStoreSettings();
  const templates = (data?.settings?.email_templates ?? {}) as Record<string, { subject?: string; enabled?: boolean }>;
  return (
    <SettingsLayout title="Email templates" description="Transactional emails sent to customers and admins.">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {EMAIL_TEMPLATES.map((template) => {
          const stored = templates[template.key] ?? {};
          const enabled = stored.enabled !== false;
          return (
            <div key={template.key} className="flex flex-col gap-2 rounded-[16px] bg-[var(--gn-surface)] p-4 shadow-[var(--gn-card-shadow)]">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-[12.5px] font-semibold text-[var(--gn-text)]">
                  <Mail className="h-3.5 w-3.5 text-[var(--gn-accent-text)]" /> {template.label}
                </span>
                <span className={`rounded-full px-2 py-0.5 text-[9.5px] font-medium ${enabled ? "bg-[var(--gn-positive-bg)] text-[var(--gn-positive-text)]" : "bg-[var(--gn-neutral-bg)] text-[var(--gn-neutral-text)]"}`}>
                  {enabled ? "Enabled" : "Disabled"}
                </span>
              </div>
              <p className="text-[10.5px] text-[var(--gn-text-muted)]">{template.description}</p>
              <p className="truncate rounded-[8px] bg-[var(--gn-app)] px-2 py-1 font-mono text-[9.5px] text-[var(--gn-text-muted)]">{stored.subject || `Your ${template.label.toLowerCase()} · GreenNest`}</p>
              <div className="mt-auto flex items-center justify-between">
                <LinkButton href={`/admin/settings/email/${template.key}/edit`} variant="secondary" size="sm">Edit template <ArrowRight className="h-3 w-3" /></LinkButton>
              </div>
            </div>
          );
        })}
      </div>
    </SettingsLayout>
  );
}

export function EmailTemplateEditPage() {
  const params = useParams<{ template: string }>();
  const qc = useQueryClient();
  const template = params?.template ?? "";
  const meta = EMAIL_TEMPLATES.find((entry) => entry.key === template) ?? { key: template, label: template, description: "" };
  const { data, isLoading, isError, refetch } = useStoreSettings();
  const stored = ((data?.settings?.email_templates as Record<string, Record<string, unknown>>) ?? {})[template] ?? {};
  const [subject, setSubject] = useState<string | null>(null);
  const [body, setBody] = useState<string | null>(null);
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const value = { subject: subject ?? String(stored.subject ?? `Your ${meta.label.toLowerCase()} · GreenNest`), body: body ?? String(stored.body ?? "Hi {{customer_name}},\n\n{{message}}\n\nWarmly,\nThe GreenNest team"), enabled: enabled ?? stored.enabled !== false };

  const save = useMutation({
    mutationFn: async () => {
      if (!data?.id) throw new Error("Store settings are not initialised yet");
      const templates = { ...((data.settings?.email_templates as Record<string, unknown>) ?? {}), [template]: value };
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: data.id, values: { settings: { ...(data.settings ?? {}), email_templates: templates } } }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error?.message || "Could not save the template");
      return json.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-store-settings"] });
      toast("Email template saved");
    },
    onError: (err: Error) => toast(err.message, "error"),
  });

  if (isLoading) return <PageSkeleton rows={2} />;
  if (isError) return <ErrorState title="Couldn't load settings" onRetry={() => refetch()} />;

  return (
    <SettingsLayout title={`Edit · ${meta.label}`} description={meta.description} backHref="/admin/settings/email" backLabel="Back to email templates">
      <FormCard title="Template">
        <Field label="Subject line"><TextInput value={value.subject} onChange={(event) => setSubject(event.target.value)} /></Field>
        <Field label="Body" hint="Use {{customer_name}}, {{order_number}}, {{message}} placeholders.">
          <TextArea rows={10} value={value.body} onChange={(event) => setBody(event.target.value)} className="font-mono text-[11px]" />
        </Field>
        <Toggle checked={value.enabled} onChange={setEnabled} label="Template enabled" />
      </FormCard>
      <div className="sticky bottom-0 flex items-center justify-between gap-2 rounded-t-[16px] border-t border-[var(--gn-border)] bg-[var(--gn-app)]/95 px-3 py-2.5 backdrop-blur">
        <span className="text-[10.5px] text-[var(--gn-text-muted)]">Changes are saved to store settings.</span>
        <Button size="sm" onClick={() => save.mutate()} loading={save.isPending}><Save className="h-3.5 w-3.5" /> Save template</Button>
      </div>
    </SettingsLayout>
  );
}

/* -------------------------------------------------------------------------- */
/* Notification preferences                                                   */
/* -------------------------------------------------------------------------- */

const NOTIFICATION_TYPES = [
  { key: "new_order", label: "New orders", description: "A customer places an order." },
  { key: "order_cancelled", label: "Cancelled orders", description: "An order is cancelled." },
  { key: "payment_success", label: "Successful payments", description: "A payment is captured." },
  { key: "payment_failed", label: "Failed payments", description: "A payment attempt fails." },
  { key: "new_ticket", label: "New support tickets", description: "A customer opens a ticket." },
  { key: "ticket_reply", label: "Ticket replies", description: "A customer replies to a ticket." },
  { key: "low_stock", label: "Low stock", description: "A product drops below its threshold." },
  { key: "new_review", label: "New reviews", description: "A customer reviews a product." },
  { key: "new_message", label: "Contact messages", description: "The contact form is submitted." },
];

interface Preference {
  notification_type: string;
  in_app_enabled: boolean;
  email_enabled: boolean;
}

export function NotificationPreferencesPage() {
  const qc = useQueryClient();
  const { data: preferences = [], isLoading } = useQuery<Preference[]>({
    queryKey: ["admin-notification-preferences"],
    queryFn: async () => {
      const res = await fetch("/api/admin/notification-preferences");
      const json = await res.json();
      return json.success ? json.data : [];
    },
  });

  const save = useMutation({
    mutationFn: async (payload: { type: string; inApp: boolean; email: boolean }) => {
      const res = await fetch("/api/admin/notification-preferences", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notificationType: payload.type, inAppEnabled: payload.inApp, emailEnabled: payload.email }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error?.message || "Could not save preference");
      return json.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-notification-preferences"] });
      toast("Notification preference saved");
    },
    onError: (err: Error) => toast(err.message, "error"),
  });

  return (
    <SettingsLayout title="Notifications" description="Choose which alerts you receive in the admin and by email.">
      <SectionCard title="Alert types" description="In-app notifications appear in the bell menu.">
        {isLoading ? (
          <div className="space-y-2">{Array.from({ length: 5 }).map((_, index) => <div key={index} className="gn-shimmer h-12 rounded-[10px]" />)}</div>
        ) : (
          <ul className="divide-y divide-[var(--gn-border)]">
            {NOTIFICATION_TYPES.map((type) => {
              const pref = preferences.find((entry) => entry.notification_type === type.key);
              const inApp = pref?.in_app_enabled ?? true;
              const email = pref?.email_enabled ?? false;
              return (
                <li key={type.key} className="flex flex-wrap items-center gap-3 py-3">
                  <span className="min-w-0 flex-1">
                    <span className="block text-[12px] font-medium text-[var(--gn-text)]">{type.label}</span>
                    <span className="block text-[10px] text-[var(--gn-text-muted)]">{type.description}</span>
                  </span>
                  <span className="flex items-center gap-1.5">
                    <button
                      type="button"
                      aria-pressed={inApp}
                      onClick={() => save.mutate({ type: type.key, inApp: !inApp, email })}
                      className={`rounded-full px-2.5 py-1 text-[10px] font-medium transition ${inApp ? "bg-[var(--gn-mint)] text-[var(--gn-primary)]" : "bg-[var(--gn-neutral-bg)] text-[var(--gn-neutral-text)]"}`}
                    >
                      In-app
                    </button>
                    <button
                      type="button"
                      aria-pressed={email}
                      onClick={() => save.mutate({ type: type.key, inApp, email: !email })}
                      className={`rounded-full px-2.5 py-1 text-[10px] font-medium transition ${email ? "bg-[var(--gn-mint)] text-[var(--gn-primary)]" : "bg-[var(--gn-neutral-bg)] text-[var(--gn-neutral-text)]"}`}
                    >
                      Email
                    </button>
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </SectionCard>
    </SettingsLayout>
  );
}
