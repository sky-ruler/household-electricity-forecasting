import { loadMeta } from "@/lib/data/loader";
import { OverviewClient } from "@/components/OverviewClient";

export default function HomePage() {
  const meta = loadMeta();
  return <OverviewClient meta={meta} />;
}
