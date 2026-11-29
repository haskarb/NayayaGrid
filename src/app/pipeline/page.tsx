import { getPipelineData } from "@/lib/queries";
import { PipelineClient } from "@/components/PipelineClient";

export const dynamic = "force-dynamic";

export default async function PipelinePage() {
  const data = await getPipelineData();
  return <PipelineClient initialRuns={data.runs} config={data.config} />;
}
