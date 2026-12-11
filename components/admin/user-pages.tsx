"use client";

import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  KeyRound,
  Pencil,
  Plus,
  Save,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import {
  Button,
  Card,
  DangerZone,
  DataTable,
  DetailRow,
  ErrorState,
  Field,
  FormCard,
  LinkButton,
  PageHeader,
  PageSkeleton,
  SectionCard,
  Select,
  StatCard,
  StatGrid,
  TextInput,
  Toggle,
  formatDateTime,
  toast,
  type TableColumn,
} from "@/components/admin/kit";

interface AdminUser {
  id: string;
  username: string;
  email: string;
  name: string;
  role_id: string;
  is_active: boolean;
  last_login_at: string | null;
  created_at: string;
  role?: { id: string; name: string } | null;
}

interface Role {
  id: string;
  name: string;
  description: string | null;
  permissionIds: string[];
  userCount: number;
  created_at: string;
}

interface Permission {
  id: string;
  code: string;
  module: string;
  action: string;
  description: string | null;
}

async function jsonFetch(url: string, init?: RequestInit) {
  const res = await fetch(url, init);
  const json = await res.json();
  if (!json.success) throw new Error(json.error?.message || "Request failed");
  return json.data;
}

function useUsers() {
  return useQuery<AdminUser[]>({
    queryKey: ["admin-users"],
    queryFn: () => jsonFetch("/api/admin/users"),
  });
}

function useRoles() {
  return useQuery<{ roles: Role[]; permissions: Permission[] }>({
    queryKey: ["admin-roles"],
    queryFn: () => jsonFetch("/api/admin/roles"),
  });
}

/* -------------------------------------------------------------------------- */
/* Users list                                                                 */
/* -------------------------------------------------------------------------- */

function UsersListInner() {
  const qc = useQueryClient();
  const router = useRouter();
  const { data: users = [], isLoading, isError, error, refetch } = useUsers();
  const [armed, setArmed] = useState<string | null>(null);

  const remove = useMutation({
    mutationFn: (id: string) => jsonFetch(`/api/admin/users/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-users"] });
      setArmed(null);
      toast("Admin user deleted");
    },
    onError: (err: Error) => toast(err.message, "error"),
  });

  const columns: TableColumn<AdminUser>[] = [
    {
      key: "name",
      label: "Admin",
      sortable: true,
      render: (user) => (
        <span className="flex items-center gap-2">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--gn-pill)] text-[9px] font-bold text-[var(--gn-pill-text)]">
            {user.name.slice(0, 2).toUpperCase()}
          </span>
          <span className="min-w-0">
            <span className="block truncate font-medium text-[var(--gn-text)]">{user.name}</span>
            <span className="block truncate text-[9.5px] text-[var(--gn-text-muted)]">@{user.username}</span>
          </span>
        </span>
      ),
    },
    { key: "email", label: "Email", render: (user) => <span className="text-[11px] text-[var(--gn-text-muted)]">{user.email}</span> },
    { key: "role", label: "Role", render: (user) => <span className="rounded-full bg-[var(--gn-mint)] px-2 py-0.5 text-[9.5px] font-medium text-[var(--gn-primary)]">{user.role?.name?.replace(/_/g, " ") ?? "—"}</span> },
    {
      key: "is_active",
      label: "Status",
      render: (user) => (
        <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9.5px] font-medium ${user.is_active ? "bg-[var(--gn-positive-bg)] text-[var(--gn-positive-text)]" : "bg-[var(--gn-neutral-bg)] text-[var(--gn-neutral-text)]"}`}>
          <span className="h-1.5 w-1.5 rounded-full bg-current" /> {user.is_active ? "Active" : "Inactive"}
        </span>
      ),
    },
    { key: "last_login_at", label: "Last login", render: (user) => <span className="whitespace-nowrap text-[10.5px] text-[var(--gn-text-muted)]">{user.last_login_at ? formatDateTime(user.last_login_at) : "Never"}</span> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Admin users"
        description="Everyone with access to the GreenNest admin workspace."
        actions={<LinkButton href="/admin/settings/users/new"><Plus className="h-3.5 w-3.5" /> Add admin user</LinkButton>}
      />
      <StatGrid>
        <StatCard label="Admin users" value={users.length} icon={Users} tone="mint" />
        <StatCard label="Active" value={users.filter((user) => user.is_active).length} icon={ShieldCheck} tone="green" />
        <StatCard label="Roles in use" value={new Set(users.map((user) => user.role_id)).size} icon={KeyRound} tone="amber" />
        <StatCard label="Inactive" value={users.filter((user) => !user.is_active).length} icon={UserPlus} tone="pink" />
      </StatGrid>
      <DataTable
        rows={users}
        columns={columns}
        getId={(user) => user.id}
        isLoading={isLoading}
        isError={isError}
        error={error}
        onRetry={() => refetch()}
        onRowClick={(user) => router.push(`/admin/settings/users/${user.id}/edit`)}
        emptyTitle="No admin users yet"
        emptyDescription="Create the first admin user to share access."
        emptyIcon={Users}
        rowActions={(user) =>
          armed === user.id ? (
            <span className="inline-flex items-center gap-1">
              <button type="button" onClick={() => remove.mutate(user.id)} disabled={remove.isPending} className="rounded-full bg-red-600 px-2.5 py-1 text-[9.5px] font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:bg-red-400">Confirm delete</button>
              <button type="button" onClick={() => setArmed(null)} className="rounded-full border border-[var(--gn-border)] bg-[var(--gn-surface)] px-2 py-1 text-[9.5px] font-medium text-[var(--gn-text)] transition hover:bg-[var(--gn-surface-sage)]">Cancel</button>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1">
              <Link href={`/admin/settings/users/${user.id}/edit`} aria-label={`Edit ${user.name}`} className="rounded-full p-1.5 text-[var(--gn-text-muted)] transition hover:bg-[var(--gn-mint)] hover:text-[var(--gn-text)]">
                <Pencil className="h-3.5 w-3.5" />
              </Link>
              <button type="button" onClick={() => setArmed(user.id)} aria-label={`Delete ${user.name}`} className="rounded-full border border-red-200 bg-red-50 p-1.5 text-red-600 transition hover:border-red-300 hover:bg-red-100 hover:text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300 dark:hover:bg-red-950/50">
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </span>
          )
        }
      />
    </div>
  );
}

export function UsersListPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <UsersListInner />
    </Suspense>
  );
}

/* -------------------------------------------------------------------------- */
/* User form                                                                  */
/* -------------------------------------------------------------------------- */

function UserFormInner({ mode }: { mode: "new" | "edit" }) {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const qc = useQueryClient();
  const id = params?.id ?? "";
  const { data: rolesData } = useRoles();
  const { data: user, isLoading, isError, error, refetch } = useQuery<AdminUser>({
    queryKey: ["admin-user", id],
    queryFn: () => jsonFetch(`/api/admin/users/${id}`),
    enabled: mode === "edit" && Boolean(id),
  });
  const [form, setForm] = useState<{ username: string; name: string; email: string; password: string; roleId: string; isActive: boolean } | null>(null);
  const roles = rolesData?.roles ?? [];
  const value = form ?? {
    username: user?.username ?? "",
    name: user?.name ?? "",
    email: user?.email ?? "",
    password: "",
    roleId: user?.role_id ?? roles[0]?.id ?? "",
    isActive: user?.is_active ?? true,
  };

  const save = useMutation({
    mutationFn: async () => {
      const payload: Record<string, unknown> = {
        username: value.username,
        name: value.name,
        email: value.email,
        roleId: value.roleId,
        isActive: value.isActive,
      };
      if (value.password) payload.password = value.password;
      if (mode === "new") {
        if (!value.password) throw new Error("A password is required");
        return jsonFetch("/api/admin/users", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      }
      return jsonFetch(`/api/admin/users/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-users"] });
      toast(mode === "new" ? "Admin user created" : "Admin user updated");
      router.push("/admin/settings/users");
    },
    onError: (err: Error) => toast(err.message, "error"),
  });

  if (mode === "edit" && isLoading) return <PageSkeleton rows={2} />;
  if (mode === "edit" && isError) return <ErrorState title="Couldn't load this admin user" description={error instanceof Error ? error.message : undefined} onRetry={() => refetch()} />;

  return (
    <div className="space-y-4">
      <PageHeader
        backHref="/admin/settings/users"
        backLabel="Back to admin users"
        breadcrumbs={[{ label: "Settings", href: "/admin/settings" }, { label: "Admin users", href: "/admin/settings/users" }, { label: mode === "new" ? "New" : "Edit" }]}
        title={mode === "new" ? "Add admin user" : `Edit ${user?.name ?? "admin"}`}
        description="Administrators sign in with their username or email and a password."
      />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <FormCard title="Account">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Full name" required><TextInput value={value.name} onChange={(event) => setForm({ ...value, name: event.target.value })} /></Field>
            <Field label="Username" required><TextInput value={value.username} onChange={(event) => setForm({ ...value, username: event.target.value })} /></Field>
            <Field label="Email" required className="sm:col-span-2"><TextInput type="email" value={value.email} onChange={(event) => setForm({ ...value, email: event.target.value })} /></Field>
            <Field label="Role" required>
              <Select value={value.roleId} onChange={(event) => setForm({ ...value, roleId: event.target.value })}>
                <option value="">Select a role...</option>
                {roles.map((role) => <option key={role.id} value={role.id}>{role.name.replace(/_/g, " ")}</option>)}
              </Select>
            </Field>
            <Field label={mode === "new" ? "Password" : "New password (optional)"} required={mode === "new"} hint="At least 8 characters.">
              <TextInput type="password" autoComplete="new-password" value={value.password} onChange={(event) => setForm({ ...value, password: event.target.value })} />
            </Field>
            <div className="sm:col-span-2">
              <Toggle checked={value.isActive} onChange={(checked) => setForm({ ...value, isActive: checked })} label="Account active" description="Inactive admins cannot sign in." />
            </div>
          </div>
        </FormCard>
        <div className="xl:sticky xl:top-4 xl:self-start">
          <SectionCard title="Summary">
            <dl>
              <DetailRow label="Name" value={value.name || "—"} />
              <DetailRow label="Role" value={roles.find((role) => role.id === value.roleId)?.name.replace(/_/g, " ") ?? "—"} />
              <DetailRow label="Status" value={value.isActive ? "Active" : "Inactive"} />
            </dl>
            <div className="mt-3 space-y-2 border-t border-[var(--gn-border)] pt-3">
              <Button className="w-full" onClick={() => save.mutate()} loading={save.isPending} disabled={!value.name || !value.username || !value.email || !value.roleId}>
                <Save className="h-3.5 w-3.5" /> {mode === "new" ? "Create user" : "Save changes"}
              </Button>
              <Button variant="secondary" className="w-full" onClick={() => router.push("/admin/settings/users")}>Cancel</Button>
            </div>
          </SectionCard>
        </div>
      </div>
    </div>
  );
}

export function UserFormPage({ mode }: { mode: "new" | "edit" }) {
  return (
    <Suspense fallback={<PageSkeleton rows={2} />}>
      <UserFormInner mode={mode} />
    </Suspense>
  );
}

/* -------------------------------------------------------------------------- */
/* Roles list                                                                 */
/* -------------------------------------------------------------------------- */

function RolesListInner() {
  const qc = useQueryClient();
  const { data, isLoading, isError, error, refetch } = useRoles();
  const [armed, setArmed] = useState<string | null>(null);
  const roles = data?.roles ?? [];
  const permissions = data?.permissions ?? [];

  const remove = useMutation({
    mutationFn: (id: string) => jsonFetch(`/api/admin/roles/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-roles"] });
      setArmed(null);
      toast("Role deleted");
    },
    onError: (err: Error) => toast(err.message, "error"),
  });

  return (
    <div className="space-y-4">
      <PageHeader
        title="Roles & permissions"
        description="Control which modules and actions each role can use."
        actions={<LinkButton href="/admin/settings/roles/new"><Plus className="h-3.5 w-3.5" /> New role</LinkButton>}
      />
      <StatGrid>
        <StatCard label="Roles" value={roles.length} icon={KeyRound} tone="mint" />
        <StatCard label="Permissions" value={permissions.length} icon={ShieldCheck} tone="green" />
        <StatCard label="Assigned admins" value={roles.reduce((sum, role) => sum + role.userCount, 0)} icon={Users} tone="amber" />
        <StatCard label="Modules" value={new Set(permissions.map((permission) => permission.module)).size} icon={KeyRound} tone="pink" />
      </StatGrid>

      {isError ? (
        <ErrorState title="Couldn't load roles" description={error instanceof Error ? error.message : undefined} onRetry={() => refetch()} />
      ) : isLoading ? (
        <PageSkeleton rows={2} />
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {roles.map((role) => (
            <Card key={role.id} className="flex flex-col gap-2">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-semibold text-[var(--gn-text)]">{role.name.replace(/_/g, " ")}</p>
                  <p className="line-clamp-2 text-[10.5px] text-[var(--gn-text-muted)]">{role.description || "No description"}</p>
                </div>
                <span className="shrink-0 rounded-full bg-[var(--gn-mint)] px-2 py-0.5 text-[9.5px] font-semibold text-[var(--gn-primary)]">{role.userCount} user{role.userCount === 1 ? "" : "s"}</span>
              </div>
              <p className="text-[10px] text-[var(--gn-text-muted)]">{role.permissionIds.length} of {permissions.length} permissions</p>
              <div className="mt-auto flex items-center gap-1.5">
                <LinkButton href={`/admin/settings/roles/${role.id}/edit`} variant="secondary" size="sm"><Pencil className="h-3 w-3" /> Edit</LinkButton>
                {armed === role.id ? (
                  <span className="flex items-center gap-1">
                    <button type="button" onClick={() => remove.mutate(role.id)} disabled={remove.isPending} className="rounded-full bg-red-600 px-2.5 py-1 text-[9.5px] font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:bg-red-400">Confirm</button>
                    <button type="button" onClick={() => setArmed(null)} className="rounded-full border border-[var(--gn-border)] bg-[var(--gn-surface)] px-2 py-1 text-[9.5px] font-medium text-[var(--gn-text)] transition hover:bg-[var(--gn-surface-sage)]">Cancel</button>
                  </span>
                ) : (
                  <Button variant="ghost" size="sm" onClick={() => setArmed(role.id)} aria-label={`Delete ${role.name}`}><Trash2 className="h-3 w-3" /></Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export function RolesListPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <RolesListInner />
    </Suspense>
  );
}

/* -------------------------------------------------------------------------- */
/* Role form with permission matrix                                           */
/* -------------------------------------------------------------------------- */

function RoleFormInner({ mode }: { mode: "new" | "edit" }) {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const qc = useQueryClient();
  const id = params?.id ?? "";
  const { data, isLoading, isError, error, refetch } = useQuery<{ role: Role; permissions: Permission[] }>({
    queryKey: ["admin-role", id],
    queryFn: () => jsonFetch(`/api/admin/roles/${id}`),
    enabled: mode === "edit" && Boolean(id),
  });
  const { data: allRoles } = useRoles();
  const permissions = useMemo(
    () => data?.permissions ?? allRoles?.permissions ?? [],
    [data?.permissions, allRoles?.permissions]
  );
  const [form, setForm] = useState<{ name: string; description: string; permissionIds: string[] } | null>(null);
  const value = form ?? {
    name: data?.role.name ?? "",
    description: data?.role.description ?? "",
    permissionIds: data?.role.permissionIds ?? [],
  };

  const modules = useMemo(() => {
    const map = new Map<string, Permission[]>();
    for (const permission of permissions) {
      const list = map.get(permission.module) ?? [];
      list.push(permission);
      map.set(permission.module, list);
    }
    return [...map.entries()];
  }, [permissions]);

  const toggle = (permissionId: string) => {
    const next = value.permissionIds.includes(permissionId)
      ? value.permissionIds.filter((entry) => entry !== permissionId)
      : [...value.permissionIds, permissionId];
    setForm({ ...value, permissionIds: next });
  };

  const save = useMutation({
    mutationFn: async () => {
      const payload = { name: value.name, description: value.description, permissionIds: value.permissionIds };
      if (mode === "new") return jsonFetch("/api/admin/roles", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      return jsonFetch(`/api/admin/roles/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-roles"] });
      toast(mode === "new" ? "Role created" : "Role updated");
      router.push("/admin/settings/roles");
    },
    onError: (err: Error) => toast(err.message, "error"),
  });

  if (mode === "edit" && isLoading) return <PageSkeleton rows={3} />;
  if (mode === "edit" && isError) return <ErrorState title="Couldn't load this role" description={error instanceof Error ? error.message : undefined} onRetry={() => refetch()} />;

  return (
    <div className="space-y-4">
      <PageHeader
        backHref="/admin/settings/roles"
        backLabel="Back to roles"
        breadcrumbs={[{ label: "Settings", href: "/admin/settings" }, { label: "Roles", href: "/admin/settings/roles" }, { label: mode === "new" ? "New" : "Edit" }]}
        title={mode === "new" ? "New role" : `Edit ${data?.role.name.replace(/_/g, " ") ?? "role"}`}
        description="Grant only the permissions this role needs."
      />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-4">
          <FormCard title="Role details">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Role name" required><TextInput value={value.name} onChange={(event) => setForm({ ...value, name: event.target.value })} placeholder="e.g. Order manager" /></Field>
              <Field label="Description"><TextInput value={value.description} onChange={(event) => setForm({ ...value, description: event.target.value })} /></Field>
            </div>
          </FormCard>
          <SectionCard title="Permissions" description={`${value.permissionIds.length} granted`}>
            <div className="space-y-3">
              {modules.map(([module, list]) => {
                const allSelected = list.every((permission) => value.permissionIds.includes(permission.id));
                return (
                  <div key={module} className="rounded-[12px] border border-[var(--gn-border)] p-3">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <p className="text-[11.5px] font-semibold capitalize text-[var(--gn-text)]">{module}</p>
                      <button
                        type="button"
                        onClick={() =>
                          setForm({
                            ...value,
                            permissionIds: allSelected
                              ? value.permissionIds.filter((entry) => !list.some((permission) => permission.id === entry))
                              : [...new Set([...value.permissionIds, ...list.map((permission) => permission.id)])],
                          })
                        }
                        className="text-[9.5px] font-medium text-[var(--gn-primary)] hover:underline"
                      >
                        {allSelected ? "Clear all" : "Select all"}
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                      {list.map((permission) => (
                        <label key={permission.id} className="flex cursor-pointer items-center gap-1.5 text-[10.5px] text-[var(--gn-text)]">
                          <input
                            type="checkbox"
                            checked={value.permissionIds.includes(permission.id)}
                            onChange={() => toggle(permission.id)}
                            className="h-3.5 w-3.5 rounded accent-[var(--gn-primary)]"
                          />
                          <span className="capitalize">{permission.action}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </SectionCard>
          {mode === "edit" ? (
            <DangerZone title="Delete role" description="Only possible when no admin user uses it.">
              <Button variant="dangerSolid" onClick={() => router.push("/admin/settings/roles")}>Back to roles</Button>
            </DangerZone>
          ) : null}
        </div>
        <div className="xl:sticky xl:top-4 xl:self-start">
          <SectionCard title="Summary">
            <dl>
              <DetailRow label="Name" value={value.name || "—"} />
              <DetailRow label="Permissions" value={`${value.permissionIds.length} / ${permissions.length}`} />
            </dl>
            <div className="mt-3 space-y-2 border-t border-[var(--gn-border)] pt-3">
              <Button className="w-full" onClick={() => save.mutate()} loading={save.isPending} disabled={!value.name}>
                <Save className="h-3.5 w-3.5" /> {mode === "new" ? "Create role" : "Save role"}
              </Button>
              <Button variant="secondary" className="w-full" onClick={() => router.push("/admin/settings/roles")}>Cancel</Button>
            </div>
          </SectionCard>
        </div>
      </div>
    </div>
  );
}

export function RoleFormPage({ mode }: { mode: "new" | "edit" }) {
  return (
    <Suspense fallback={<PageSkeleton rows={3} />}>
      <RoleFormInner mode={mode} />
    </Suspense>
  );
}
