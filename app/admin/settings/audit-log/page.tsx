import { ResourceListPage } from "@/components/admin/resource-pages";

export default function Page() {
  return <ResourceListPage resourceKey="audit-logs" basePath="/admin/settings/audit-log" />;
}
