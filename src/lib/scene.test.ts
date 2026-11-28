import { describe, expect, it } from "vitest";
import { TEMPLATES } from "./templates";
import { buildPreview, edgeAnchors, toSkeleton, type SceneNode } from "./scene";

const node = (overrides: Partial<SceneNode> = {}): SceneNode => ({
  id: "node",
  kind: "rectangle",
  x: 0,
  y: 0,
  w: 100,
  h: 50,
  label: "Node",
  ...overrides,
});

describe("starter templates", () => {
  it("ships six distinct templates covering the requested diagram types", () => {
    expect(TEMPLATES).toHaveLength(6);

    const categories = TEMPLATES.map((template) => template.category).join(" ");
    expect(categories).toMatch(/Flowchart/);
    expect(categories).toMatch(/Software architecture/);
    expect(categories).toMatch(/Network/);
    expect(categories).toMatch(/UML/);
    expect(categories).toMatch(/Database/);
    expect(categories).toMatch(/Brainstorm/);

    const ids = new Set(TEMPLATES.map((template) => template.id));
    expect(ids.size).toBe(TEMPLATES.length);
  });

  it("only references existing nodes from edges", () => {
    for (const template of TEMPLATES) {
      const ids = new Set(template.scene.nodes.map((entry) => entry.id));
      for (const edge of template.scene.edges) {
        expect(ids.has(edge.from)).toBe(true);
        expect(ids.has(edge.to)).toBe(true);
        expect(edge.from).not.toBe(edge.to);
      }
    }
  });

  it("has sane geometry for every node", () => {
    for (const template of TEMPLATES) {
      for (const entry of template.scene.nodes) {
        expect(Number.isFinite(entry.x)).toBe(true);
        expect(Number.isFinite(entry.y)).toBe(true);
        expect(entry.w).toBeGreaterThan(0);
        expect(entry.h).toBeGreaterThan(0);
        expect(entry.label?.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it("builds a skeleton with a node and an arrow per edge", () => {
    for (const template of TEMPLATES) {
      const skeleton = toSkeleton(template.scene);
      expect(skeleton).toHaveLength(
        template.scene.nodes.length + template.scene.edges.length,
      );

      const ids = new Set(skeleton.map((element) => element.id as string));
      expect(ids.size).toBe(skeleton.length);

      const arrows = skeleton.filter((element) => element.type === "arrow");
      expect(arrows).toHaveLength(template.scene.edges.length);

      for (const arrow of arrows) {
        const start = arrow.start as { id: string };
        const end = arrow.end as { id: string };
        expect(ids.has(start.id)).toBe(true);
        expect(ids.has(end.id)).toBe(true);
        expect(typeof arrow.x).toBe("number");
        expect(typeof arrow.y).toBe("number");
      }

      for (const element of skeleton) {
        expect(typeof element.x).toBe("number");
        expect(typeof element.y).toBe("number");
        expect(element.strokeColor).toMatch(/^#/);
        if (element.type !== "arrow") {
          expect(element.backgroundColor).toBeDefined();
        }
      }
    }
  });

  it("keeps every skeleton element drawable", () => {
    const skeleton = toSkeleton(TEMPLATES[0].scene);
    for (const element of skeleton) {
      expect(element.type).toBeDefined();
      expect(element.strokeColor).toMatch(/^#/);
      expect(["rectangle", "ellipse", "diamond", "arrow"]).toContain(element.type);
    }
  });

  it("derives a thumbnail from the real geometry", () => {
    for (const template of TEMPLATES) {
      const preview = buildPreview(template.scene);
      expect(preview.width).toBeGreaterThan(0);
      expect(preview.height).toBeGreaterThan(0);
      expect(preview.shapes).toHaveLength(template.scene.nodes.length);
      expect(preview.edges).toHaveLength(template.scene.edges.length);

      for (const shape of preview.shapes) {
        expect(shape.x).toBeGreaterThanOrEqual(0);
        expect(shape.y).toBeGreaterThanOrEqual(0);
        expect(shape.x + shape.w).toBeLessThanOrEqual(preview.width);
        expect(shape.y + shape.h).toBeLessThanOrEqual(preview.height);
      }
    }
  });
});

describe("edge anchoring", () => {
  it("uses side edges for horizontally arranged nodes", () => {
    const anchors = edgeAnchors(
      node({ x: 0, y: 0, w: 100, h: 50 }),
      node({ id: "b", x: 300, y: 0, w: 120, h: 50 }),
    );

    expect(anchors).toEqual({ x1: 100, y1: 25, x2: 300, y2: 25 });
  });

  it("uses top and bottom edges for a vertical flow", () => {
    const anchors = edgeAnchors(
      node({ x: 0, y: 0, w: 100, h: 50 }),
      node({ id: "b", x: 0, y: 200, w: 100, h: 50 }),
    );

    expect(anchors).toEqual({ x1: 50, y1: 50, x2: 50, y2: 200 });
  });

  it("faces the arrow backwards when the target sits on the left", () => {
    const anchors = edgeAnchors(
      node({ x: 300, y: 0, w: 100, h: 50 }),
      node({ id: "b", x: 0, y: 0, w: 100, h: 50 }),
    );

    expect(anchors).toEqual({ x1: 300, y1: 25, x2: 100, y2: 25 });
  });
});
