import { getOverviewData } from "@/lib/queries";
import { DashboardClient } from "@/components/DashboardClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const overview = await getOverviewData();
  return <DashboardClient initialOverview={overview} />;
}
