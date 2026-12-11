import { ReportPage } from "@/components/admin/report-pages";

const KINDS = ["sales", "revenue", "orders", "products", "inventory", "customers", "categories", "coupons"];

export function generateStaticParams() {
  return KINDS.map((kind) => ({ kind }));
}

export default async function Page({ params }: { params: Promise<{ kind: string }> }) {
  const { kind } = await params;
  return <ReportPage kind={kind} />;
}
