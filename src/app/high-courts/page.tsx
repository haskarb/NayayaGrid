import { getHighCourtsData } from "@/lib/queries";
import { HighCourtsClient } from "@/components/HighCourtsClient";

export const dynamic = "force-dynamic";

export default async function HighCourtsPage() {
  const data = await getHighCourtsData();
  return (
    <HighCourtsClient
      summary={data.summary}
      highCourts={data.highCourts}
      supremeCourtReference={data.supremeCourtReference}
    />
  );
}
