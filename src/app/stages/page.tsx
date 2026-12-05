import { getBottlenecksData } from "@/lib/queries";
import { StagesClient } from "@/components/StagesClient";

export const dynamic = "force-dynamic";

export default async function StagesPage({
  searchParams,
}: {
  searchParams: Promise<{ state?: string }>;
}) {
  const { state } = await searchParams;
  const data = await getBottlenecksData(state);
  return <StagesClient initialData={data} />;
}
