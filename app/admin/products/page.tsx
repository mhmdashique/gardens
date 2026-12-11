import { ResourceListPage } from "@/components/admin/resource-pages";

export default function Page() {
  return <ResourceListPage resourceKey="products" basePath="/admin/products" allowGrid />;
}