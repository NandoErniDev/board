export type NodeKind = "rectangle" | "ellipse" | "diamond";

export type Tone = "neutral" | "accent" | "info" | "success" | "warn" | "plain";

export type SceneNode = {
  id: string;
  kind: NodeKind;
  x: number;
  y: number;
  w: number;
  h: number;
  label?: string;
  tone?: Tone;
  fontSize?: number;
};

export type SceneEdge = {
  from: string;
  to: string;
  label?: string;
  dashed?: boolean;
  arrowhead?: "arrow" | "triangle" | "bar" | "dot" | null;
};

export type SceneDefinition = {
  nodes: SceneNode[];
  edges: SceneEdge[];
};

/** Loose element description handed to convertToExcalidrawElements(). */
export type SkeletonElement = Record<string, unknown>;

export const TONE_STYLES: Record<Tone, { fill: string; stroke: string }> = {
  neutral: { fill: "#f6f6f9", stroke: "#3c404b" },
  accent: { fill: "#ecebfd", stroke: "#4f4bc4" },
  info: { fill: "#e8f1fd", stroke: "#2f5fa8" },
  success: { fill: "#e9f5ed", stroke: "#2f6f45" },
  warn: { fill: "#fdf2e6", stroke: "#8a5a1e" },
  plain: { fill: "transparent", stroke: "#5a5f6b" },
};

const FONT_FAMILY = 2;
const EDGE_COLOR = "#4b4f5a";
const EDGE_LABEL_COLOR = "#5c6270";

function centerOf(node: SceneNode): { x: number; y: number } {
  return { x: node.x + node.w / 2, y: node.y + node.h / 2 };
}

export type Anchors = { x1: number; y1: number; x2: number; y2: number };

/** Picks the facing edges of two nodes so arrows leave and enter cleanly. */
export function edgeAnchors(from: SceneNode, to: SceneNode): Anchors {
  const a = centerOf(from);
  const b = centerOf(to);
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const horizontalRatio =
    Math.abs(dx) / Math.max(1, from.w / 2 + to.w / 2);
  const verticalRatio = Math.abs(dy) / Math.max(1, from.h / 2 + to.h / 2);

  if (horizontalRatio >= verticalRatio) {
    return dx >= 0
      ? { x1: from.x + from.w, y1: a.y, x2: to.x, y2: b.y }
      : { x1: from.x, y1: a.y, x2: to.x + to.w, y2: b.y };
  }

  return dy >= 0
    ? { x1: a.x, y1: from.y + from.h, x2: b.x, y2: to.y }
    : { x1: a.x, y1: from.y, x2: b.x, y2: to.y + to.h };
}

export function toSkeleton(definition: SceneDefinition): SkeletonElement[] {
  const nodesById = new Map(definition.nodes.map((node) => [node.id, node]));
  const elements: SkeletonElement[] = [];

  for (const node of definition.nodes) {
    const tone = TONE_STYLES[node.tone ?? "neutral"];
    elements.push({
      type: node.kind,
      id: node.id,
      x: node.x,
      y: node.y,
      width: node.w,
      height: node.h,
      strokeColor: tone.stroke,
      backgroundColor: tone.fill,
      fillStyle: "solid",
      strokeWidth: 2,
      strokeStyle: "solid",
      roughness: 0,
      opacity: 100,
      ...(node.kind === "rectangle"
        ? { roundness: { type: 3 } }
        : node.kind === "diamond"
          ? { roundness: { type: 2 } }
          : {}),
      ...(node.label
        ? {
            label: {
              text: node.label,
              fontSize: node.fontSize ?? 15,
              fontFamily: FONT_FAMILY,
              textAlign: "center",
              verticalAlign: "middle",
              strokeColor: tone.stroke,
            },
          }
        : {}),
    });
  }

  definition.edges.forEach((edge, index) => {
    const from = nodesById.get(edge.from);
    const to = nodesById.get(edge.to);
    if (!from || !to) {
      return;
    }
    const anchors = edgeAnchors(from, to);
    const deltaX = anchors.x2 - anchors.x1;
    const deltaY = anchors.y2 - anchors.y1;
    elements.push({
      type: "arrow",
      id: `edge-${edge.from}-${edge.to}-${index}`,
      x: anchors.x1,
      y: anchors.y1,
      width: deltaX,
      height: deltaY,
      points: [
        [0, 0],
        [deltaX, deltaY],
      ],
      strokeColor: EDGE_COLOR,
      strokeWidth: 1.5,
      strokeStyle: edge.dashed ? "dashed" : "solid",
      roughness: 0,
      start: { id: from.id },
      end: { id: to.id },
      startArrowhead: null,
      endArrowhead: edge.arrowhead === undefined ? "arrow" : edge.arrowhead,
      ...(edge.label
        ? {
            label: {
              text: edge.label,
              fontSize: 12,
              fontFamily: FONT_FAMILY,
              strokeColor: EDGE_LABEL_COLOR,
            },
          }
        : {}),
    });
  });

  return elements;
}

export type PreviewShape = {
  kind: NodeKind;
  x: number;
  y: number;
  w: number;
  h: number;
  fill: string;
  stroke: string;
};

export type PreviewEdge = {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  dashed?: boolean;
};

export type Preview = {
  width: number;
  height: number;
  shapes: PreviewShape[];
  edges: PreviewEdge[];
};

/** Wireframe thumbnail derived from the real template geometry. */
export function buildPreview(definition: SceneDefinition): Preview {
  const padding = 18;
  const nodes = definition.nodes;

  if (nodes.length === 0) {
    return { width: 320, height: 180, shapes: [], edges: [] };
  }

  const bounds = nodes.reduce(
    (acc, node) => ({
      minX: Math.min(acc.minX, node.x),
      minY: Math.min(acc.minY, node.y),
      maxX: Math.max(acc.maxX, node.x + node.w),
      maxY: Math.max(acc.maxY, node.y + node.h),
    }),
    { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity },
  );

  const shiftX = (value: number) => value - bounds.minX + padding;
  const shiftY = (value: number) => value - bounds.minY + padding;

  const shapes: PreviewShape[] = nodes.map((node) => {
    const tone = TONE_STYLES[node.tone ?? "neutral"];
    return {
      kind: node.kind,
      x: shiftX(node.x),
      y: shiftY(node.y),
      w: node.w,
      h: node.h,
      fill: tone.fill === "transparent" ? "none" : tone.fill,
      stroke: tone.stroke,
    };
  });

  const nodesById = new Map(nodes.map((node) => [node.id, node]));
  const edges: PreviewEdge[] = [];

  for (const edge of definition.edges) {
    const from = nodesById.get(edge.from);
    const to = nodesById.get(edge.to);
    if (!from || !to) {
      continue;
    }
    const anchors = edgeAnchors(from, to);
    edges.push({
      x1: shiftX(anchors.x1),
      y1: shiftY(anchors.y1),
      x2: shiftX(anchors.x2),
      y2: shiftY(anchors.y2),
      dashed: edge.dashed,
    });
  }

  return {
    width: bounds.maxX - bounds.minX + padding * 2,
    height: bounds.maxY - bounds.minY + padding * 2,
    shapes,
    edges,
  };
}
