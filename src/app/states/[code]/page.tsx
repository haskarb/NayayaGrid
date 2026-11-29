import { notFound } from "next/navigation";
import { getStateDetailData } from "@/lib/queries";
import { StateFullReportClient } from "@/components/StateFullReportClient";

export const dynamic = "force-dynamic";

export default async function StateReportPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const detail = await getStateDetailData(code);
  if (!detail) {
    notFound();
  }
  return <StateFullReportClient detail={detail} />;
}
