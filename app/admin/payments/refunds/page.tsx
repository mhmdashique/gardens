import { ResourceListPage } from "@/components/admin/resource-pages";

export default function Page() {
  return <ResourceListPage resourceKey="refunds" basePath="/admin/payments/refunds" />;
}
