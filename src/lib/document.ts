import { DOCUMENT_FORMAT, DOCUMENT_VERSION, MAX_ELEMENTS, sanitizeName } from "./format";

export type Theme = "light" | "dark";

export type BoardElement = {
  id: string;
  type: string;
  x: number;
  y: number;
  width: number;
  height: number;
  isDeleted?: boolean;
  [key: string]: unknown;
};

export type BoardSettings = {
  grid: boolean;
  snap: boolean;
};

export type BoardView = {
  scrollX: number;
  scrollY: number;
  zoom: number;
};

export type BoardDocument = {
  format: string;
  version: number;
  name: string;
  createdAt: number;
  updatedAt: number;
  elements: BoardElement[];
  files: Record<string, unknown>;
  settings: BoardSettings;
  view?: BoardView;
};

export type ParseResult =
  | { ok: true; document: BoardDocument; warnings: string[] }
  | { ok: false; error: string };

export type ParseOptions = {
  now?: number;
  fallbackName?: string;
};

export const DEFAULT_SETTINGS: BoardSettings = { grid: false, snap: false };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const asFiniteNumber = (value: unknown): number | null =>
  typeof value === "number" && Number.isFinite(value) ? value : null;

const isPointList = (value: unknown): boolean =>
  Array.isArray(value) &&
  value.length > 0 &&
  value.every(
    (point) =>
      Array.isArray(point) &&
      point.length >= 2 &&
      Number.isFinite(point[0]) &&
      Number.isFinite(point[1]),
  );

let fallbackIdCounter = 0;

function fallbackId(): string {
  fallbackIdCounter += 1;
  return `board-el-${Math.random().toString(36).slice(2, 8)}-${fallbackIdCounter}`;
}

function normalizeElement(raw: unknown): BoardElement | null {
  if (!isRecord(raw)) {
    return null;
  }

  const type = typeof raw.type === "string" ? raw.type.trim() : "";
  if (!type || type === "selection") {
    return null;
  }

  const element: BoardElement = {
    ...raw,
    id: typeof raw.id === "string" && raw.id.trim() ? raw.id.trim() : fallbackId(),
    type,
    x: asFiniteNumber(raw.x) ?? 0,
    y: asFiniteNumber(raw.y) ?? 0,
    width: Math.max(0, asFiniteNumber(raw.width) ?? 0),
    height: Math.max(0, asFiniteNumber(raw.height) ?? 0),
    ...(raw.isDeleted === true ? { isDeleted: true } : {}),
  };

  if (type === "text" && typeof element.text !== "string") {
    element.text = "";
  }

  if ((type === "arrow" || type === "line") && !isPointList(element.points)) {
    element.points = [
      [0, 0],
      [element.width, element.height],
    ];
  }

  return element;
}

export function normalizeElements(
  raw: unknown,
  warnings: string[] = [],
): BoardElement[] {
  if (!Array.isArray(raw)) {
    return [];
  }

  const elements: BoardElement[] = [];
  const seen = new Set<string>();
  let skipped = 0;

  for (const entry of raw) {
    const element = normalizeElement(entry);
    if (!element || seen.has(element.id)) {
      skipped += 1;
      continue;
    }
    seen.add(element.id);
    elements.push(element);

    if (elements.length >= MAX_ELEMENTS) {
      warnings.push(`Only the first ${MAX_ELEMENTS} elements were loaded.`);
      break;
    }
  }

  if (skipped > 0) {
    warnings.push(
      `${skipped} unreadable ${skipped === 1 ? "element was" : "elements were"} skipped.`,
    );
  }

  return elements;
}

function normalizeFiles(raw: unknown): Record<string, unknown> {
  if (!isRecord(raw)) {
    return {};
  }

  const files: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(raw)) {
    if (isRecord(value) && typeof value.dataURL === "string") {
      files[key] = value;
    }
  }
  return files;
}

function normalizeSettings(raw: unknown): BoardSettings {
  if (!isRecord(raw)) {
    return { ...DEFAULT_SETTINGS };
  }
  return {
    grid: raw.grid === true,
    snap: raw.snap === true,
  };
}

function normalizeView(raw: unknown): BoardView | undefined {
  const candidate = isRecord(raw) ? raw : null;
  const zoomSource = candidate?.zoom;
  const zoomValue =
    asFiniteNumber(zoomSource) ??
    (isRecord(zoomSource) ? asFiniteNumber(zoomSource.value) : null);

  const scrollX = asFiniteNumber(candidate?.scrollX);
  const scrollY = asFiniteNumber(candidate?.scrollY);

  if (scrollX === null || scrollY === null || zoomValue === null) {
    return undefined;
  }

  return {
    scrollX,
    scrollY,
    zoom: Math.min(8, Math.max(0.05, zoomValue)),
  };
}

/**
 * Reads a BOARD document, an Excalidraw scene export or a raw scene object.
 * Unknown fields are preserved so nothing from a newer version is destroyed.
 */
export function parseDocument(input: unknown, options: ParseOptions = {}): ParseResult {
  const now = options.now ?? Date.now();
  const fallbackName = options.fallbackName ?? "Untitled board";

  let raw: unknown = input;

  if (typeof input === "string") {
    const text = input.trim();
    if (!text) {
      return { ok: false, error: "This file is empty." };
    }
    try {
      raw = JSON.parse(text);
    } catch {
      return { ok: false, error: "This file is not valid JSON." };
    }
  }

  if (!isRecord(raw)) {
    return { ok: false, error: "This file does not contain a BOARD diagram." };
  }

  if (!Array.isArray(raw.elements)) {
    return { ok: false, error: "This file does not contain any diagram elements." };
  }

  const warnings: string[] = [];
  const elements = normalizeElements(raw.elements, warnings);

  if (raw.elements.length > 0 && elements.length === 0) {
    return {
      ok: false,
      error: "None of the elements in this file could be read.",
    };
  }

  const createdAt = asFiniteNumber(raw.createdAt) ?? now;
  const updatedAt = asFiniteNumber(raw.updatedAt) ?? createdAt;
  const name =
    typeof raw.name === "string" ? sanitizeName(raw.name) : sanitizeName(fallbackName);

  return {
    ok: true,
    warnings,
    document: {
      format: DOCUMENT_FORMAT,
      version: DOCUMENT_VERSION,
      name,
      createdAt,
      updatedAt,
      elements,
      files: normalizeFiles(raw.files),
      settings: normalizeSettings(raw.settings),
      view: normalizeView(raw.view) ?? normalizeView(raw.appState),
    },
  };
}

export function serializeDocument(document: BoardDocument): string {
  return JSON.stringify(
    {
      format: DOCUMENT_FORMAT,
      version: DOCUMENT_VERSION,
      name: document.name,
      createdAt: document.createdAt,
      updatedAt: document.updatedAt,
      settings: document.settings,
      view: document.view,
      elements: document.elements,
      files: document.files,
    },
    null,
    2,
  );
}

export type BuildDocumentInput = {
  name: string;
  elements: BoardElement[];
  files?: Record<string, unknown>;
  settings?: Partial<BoardSettings>;
  view?: BoardView;
  createdAt?: number;
  updatedAt?: number;
};

export function buildDocument(input: BuildDocumentInput): BoardDocument {
  const now = input.updatedAt ?? Date.now();
  const createdAt = input.createdAt ?? now;

  return {
    format: DOCUMENT_FORMAT,
    version: DOCUMENT_VERSION,
    name: sanitizeName(input.name),
    createdAt,
    updatedAt: now,
    elements: input.elements.slice(0, MAX_ELEMENTS),
    files: input.files ?? {},
    settings: { ...DEFAULT_SETTINGS, ...input.settings },
    view: input.view,
  };
}

export function countVisibleElements(elements: readonly BoardElement[]): number {
  return elements.reduce(
    (count, element) => (element.isDeleted ? count : count + 1),
    0,
  );
}
