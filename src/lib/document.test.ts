import { describe, expect, it } from "vitest";
import {
  buildDocument,
  countVisibleElements,
  parseDocument,
  serializeDocument,
  type BoardElement,
} from "./document";
import { DEFAULT_DOCUMENT_NAME } from "./format";

const elements: BoardElement[] = [
  {
    id: "rect-1",
    type: "rectangle",
    x: 10,
    y: 20,
    width: 180,
    height: 60,
    strokeColor: "#3c404b",
    backgroundColor: "#f6f6f9",
  },
  {
    id: "text-1",
    type: "text",
    x: 24,
    y: 32,
    width: 90,
    height: 22,
    text: "Hello",
    fontSize: 20,
  },
  {
    id: "arrow-1",
    type: "arrow",
    x: 190,
    y: 50,
    width: 90,
    height: 0,
    points: [
      [0, 0],
      [90, 0],
    ],
  },
];

describe("document serialization", () => {
  it("round-trips every field the editor needs", () => {
    const document = buildDocument({
      name: "Release pipeline",
      elements,
      files: {},
      settings: { grid: true, snap: false },
      view: { scrollX: -40, scrollY: 12, zoom: 1.25 },
      createdAt: 1_000,
      updatedAt: 2_000,
    });

    const result = parseDocument(serializeDocument(document), { now: 3_000 });

    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }

    expect(result.document.name).toBe("Release pipeline");
    expect(result.document.elements).toEqual(elements);
    expect(result.document.settings).toEqual({ grid: true, snap: false });
    expect(result.document.view).toEqual({ scrollX: -40, scrollY: 12, zoom: 1.25 });
    expect(result.document.createdAt).toBe(1_000);
    expect(result.document.updatedAt).toBe(2_000);
    expect(result.warnings).toEqual([]);
    expect(result.document.format).toBe("board.naerdev.ch");
    expect(result.document.version).toBe(1);
  });

  it("serializes to readable JSON with the format marker", () => {
    const document = buildDocument({ name: "Diagram", elements });
    const text = serializeDocument(document);

    expect(text).toContain('"format": "board.naerdev.ch"');
    expect(text).toContain('"version": 1');
    expect(text.split("\n").length).toBeGreaterThan(5);
  });

  it("imports a raw Excalidraw scene and restores its viewport", () => {
    const scene = {
      type: "excalidraw",
      version: 2,
      source: "https://excalidraw.com",
      elements: [
        {
          id: "sc1",
          type: "ellipse",
          x: 0,
          y: 0,
          width: 100,
          height: 80,
          angle: 0,
        },
      ],
      appState: { scrollX: 120, scrollY: -60, zoom: { value: 1.5 } },
      files: {},
    };

    const result = parseDocument(scene, { fallbackName: "Imported scene" });

    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }
    expect(result.document.name).toBe("Imported scene");
    expect(result.document.elements).toHaveLength(1);
    expect(result.document.view).toEqual({ scrollX: 120, scrollY: -60, zoom: 1.5 });
  });

  it("rejects files that are not JSON", () => {
    const result = parseDocument("{not json");
    expect(result).toEqual({ ok: false, error: "This file is not valid JSON." });
  });

  it("rejects JSON without diagram elements", () => {
    const result = parseDocument('{"name":"empty"}');
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toMatch(/does not contain any diagram elements/);
    }
  });

  it("skips unreadable and duplicate elements, and keeps the rest", () => {
    const result = parseDocument({
      elements: [
        { id: "a", type: "rectangle", x: 0, y: 0, width: 10, height: 10 },
        { id: "a", type: "rectangle", x: 50, y: 50, width: 10, height: 10 },
        "nonsense",
        { type: "selection" },
        { id: "b", type: "diamond", x: 20, y: 20, width: 40, height: 40 },
      ],
    });

    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }
    expect(result.document.elements.map((element) => element.id)).toEqual(["a", "b"]);
    expect(result.warnings[0]).toMatch(/3 unreadable elements were skipped/);
  });

  it("repairs missing geometry and arrow points", () => {
    const result = parseDocument({
      elements: [{ id: "x", type: "arrow", x: "12", width: 40, height: 25 }],
    });

    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }
    const [element] = result.document.elements;
    expect(element.x).toBe(0);
    expect(element.y).toBe(0);
    expect(element.points).toEqual([
      [0, 0],
      [40, 25],
    ]);
    expect(element.isDeleted).toBeUndefined();
  });

  it("normalizes names and timestamps", () => {
    const result = parseDocument(
      { elements: [], name: "   My    board   ", createdAt: 42 },
      { now: 900 },
    );

    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }
    expect(result.document.name).toBe("My board");
    expect(result.document.createdAt).toBe(42);
    expect(result.document.updatedAt).toBe(42);
  });

  it("falls back to the default name", () => {
    const result = parseDocument({ elements: [] });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.document.name).toBe(DEFAULT_DOCUMENT_NAME);
    }
  });
});

describe("visible element count", () => {
  it("ignores deleted elements", () => {
    expect(
      countVisibleElements([
        { ...elements[0] },
        { ...elements[1], isDeleted: true },
      ]),
    ).toBe(1);
  });
});
