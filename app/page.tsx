import { McuCanvasApp } from "@/components/McuCanvasApp";
import { loadLocalGraph } from "@/lib/graph/load";

export default function HomePage() {
  const graphData = loadLocalGraph();
  return <McuCanvasApp graphData={graphData} />;
}
