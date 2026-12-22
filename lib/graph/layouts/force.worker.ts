import { computeForceLayoutSync } from "./force";
import type { GraphEdge, GraphNode } from "../types";

export interface ForceWorkerRequest {
  requestId: number;
  nodes: GraphNode[];
  edges: GraphEdge[];
}

self.onmessage = (event: MessageEvent<ForceWorkerRequest>) => {
  const { requestId, nodes, edges } = event.data;
  const positions = computeForceLayoutSync(nodes, edges);
  self.postMessage({ requestId, positions });
};
