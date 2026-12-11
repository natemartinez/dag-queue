import type { DagNodeDefinition } from "./types";

export const NODE_WIDTH = 168;
export const NODE_HEIGHT = 64;
export const GAP_X = 84;
export const GAP_Y = 38;

export interface NodePosition {
  x: number;
  y: number;
  layer: number;
}

export interface DagLayout {
  positions: Record<string, NodePosition>;
  edges: Array<{ from: string; to: string }>;
  width: number;
  height: number;
}

export function layoutDag(nodes: readonly DagNodeDefinition[]): DagLayout {
  if (nodes.length === 0) {
    return { positions: {}, edges: [], width: 0, height: 0 };
  }

  const byId = new Map<string, DagNodeDefinition>();
  for (const node of nodes) {
    if (byId.has(node.id)) {
      throw new Error(`Duplicate DAG node id: ${node.id}`);
    }
    byId.set(node.id, node);
  }

  for (const node of nodes) {
    for (const dep of node.deps) {
      if (!byId.has(dep)) {
        throw new Error(`Node "${node.id}" depends on unknown node "${dep}"`);
      }
    }
  }

  const dependents = new Map<string, string[]>();
  const indegree = new Map<string, number>();
  const layer = new Map<string, number>();

  for (const node of nodes) {
    indegree.set(node.id, node.deps.length);
    layer.set(node.id, 0);
    for (const dep of node.deps) {
      const list = dependents.get(dep) ?? [];
      list.push(node.id);
      dependents.set(dep, list);
    }
  }

  const queue = nodes
    .map((node) => node.id)
    .filter((id) => (indegree.get(id) ?? 0) === 0)
    .sort();

  const order: string[] = [];
  while (queue.length > 0) {
    const id = queue.shift() as string;
    order.push(id);

    for (const dependent of dependents.get(id) ?? []) {
      const nextLayer = (layer.get(id) ?? 0) + 1;
      layer.set(dependent, Math.max(layer.get(dependent) ?? 0, nextLayer));

      const remaining = (indegree.get(dependent) ?? 0) - 1;
      indegree.set(dependent, remaining);
      if (remaining === 0) {
        queue.push(dependent);
      }
    }
  }

  if (order.length !== nodes.length) {
    const cyclic = nodes
      .map((node) => node.id)
      .filter((id) => (indegree.get(id) ?? 0) > 0)
      .sort();
    throw new Error(`Cycle detected in DAG involving: ${cyclic.join(", ")}`);
  }

  const layers = new Map<number, string[]>();
  for (const node of nodes) {
    const nodeLayer = layer.get(node.id) ?? 0;
    const list = layers.get(nodeLayer) ?? [];
    list.push(node.id);
    layers.set(nodeLayer, list);
  }

  const positions: Record<string, NodePosition> = {};
  let maxLayer = 0;
  let maxRows = 0;

  for (const [nodeLayer, ids] of layers) {
    ids.sort();
    maxLayer = Math.max(maxLayer, nodeLayer);
    maxRows = Math.max(maxRows, ids.length);

    ids.forEach((id, row) => {
      positions[id] = {
        x: nodeLayer * (NODE_WIDTH + GAP_X),
        y: row * (NODE_HEIGHT + GAP_Y),
        layer: nodeLayer,
      };
    });
  }

  const edges: Array<{ from: string; to: string }> = [];
  for (const node of nodes) {
    for (const dep of node.deps) {
      edges.push({ from: dep, to: node.id });
    }
  }
  edges.sort((a, b) => a.to.localeCompare(b.to) || a.from.localeCompare(b.from));

  return {
    positions,
    edges,
    width: (maxLayer + 1) * NODE_WIDTH + maxLayer * GAP_X,
    height: maxRows * NODE_HEIGHT + Math.max(0, maxRows - 1) * GAP_Y,
  };
}
