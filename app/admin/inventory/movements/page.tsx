import { ResourceListPage } from "@/components/admin/resource-pages";

export default function Page() {
  return <ResourceListPage resourceKey="stock-movements" basePath="/admin/inventory/movements" />;
}