import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildDocument } from "./document";
import {
  DOCUMENT_KEY,
  createAutosave,
  loadStoredDocument,
  storeDocument,
  type KeyValueStore,
} from "./storage";

function memoryStore(): KeyValueStore & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value);
    },
    removeItem: (key) => {
      data.delete(key);
    },
  };
}

const document = buildDocument({
  name: "Saved board",
  elements: [{ id: "a", type: "rectangle", x: 0, y: 0, width: 40, height: 40 }],
  settings: { grid: false, snap: true },
  createdAt: 100,
  updatedAt: 200,
});

describe("local persistence", () => {
  it("stores and reloads a board", () => {
    const storage = memoryStore();

    const outcome = storeDocument(document, storage);
    expect(outcome).toEqual({ ok: true, savedAt: 200 });

    const loaded = loadStoredDocument(storage);
    expect(loaded?.name).toBe("Saved board");
    expect(loaded?.elements).toHaveLength(1);
    expect(loaded?.settings.snap).toBe(true);
  });

  it("returns null for missing or corrupt storage", () => {
    const storage = memoryStore();
    expect(loadStoredDocument(storage)).toBeNull();

    storage.setItem(DOCUMENT_KEY, "{broken");
    expect(loadStoredDocument(storage)).toBeNull();
  });

  it("reports a full quota as a readable error", () => {
    const storage: KeyValueStore = {
      getItem: () => null,
      setItem: () => {
        throw new DOMException("full", "QuotaExceededError");
      },
      removeItem: () => undefined,
    };

    const outcome = storeDocument(document, storage);
    expect(outcome.ok).toBe(false);
    if (!outcome.ok) {
      expect(outcome.error).toMatch(/too large/);
    }
  });

  it("survives storage being unavailable", () => {
    expect(storeDocument(document, null).ok).toBe(false);
    expect(loadStoredDocument(null)).toBeNull();
  });
});

describe("autosave controller", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("coalesces a burst of edits into a single write", () => {
    const save = vi.fn(() => ({ ok: true as const, savedAt: 500 }));
    const statuses: string[] = [];
    const autosave = createAutosave({
      build: () => document,
      save,
      delay: 500,
      onStatus: (status) => statuses.push(status),
    });

    autosave.schedule();
    vi.advanceTimersByTime(200);
    autosave.schedule();
    autosave.schedule();

    expect(save).not.toHaveBeenCalled();
    expect(autosave.isPending()).toBe(true);

    vi.advanceTimersByTime(500);

    expect(save).toHaveBeenCalledTimes(1);
    expect(autosave.isPending()).toBe(false);
    expect(statuses).toEqual(["saving", "saving", "saving", "saved"]);
  });

  it("flushes immediately and does nothing when idle", () => {
    const save = vi.fn(() => ({ ok: true as const, savedAt: 700 }));
    const autosave = createAutosave({ build: () => document, save, delay: 5_000 });

    autosave.flush();
    expect(save).not.toHaveBeenCalled();

    autosave.schedule();
    autosave.flush();
    expect(save).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(5_000);
    expect(save).toHaveBeenCalledTimes(1);
  });

  it("surfaces save errors and stops saving until the next edit", () => {
    const onStatus = vi.fn();
    const autosave = createAutosave({
      build: () => document,
      save: () => ({ ok: false as const, error: "Storage is full." }),
      delay: 100,
      onStatus,
    });

    autosave.schedule();
    vi.advanceTimersByTime(100);

    expect(onStatus).toHaveBeenLastCalledWith("error", { error: "Storage is full." });
    expect(autosave.isPending()).toBe(false);
  });

  it("cancels a pending write", () => {
    const save = vi.fn(() => ({ ok: true as const, savedAt: 1 }));
    const autosave = createAutosave({ build: () => document, save, delay: 300 });

    autosave.schedule();
    autosave.cancel();
    vi.advanceTimersByTime(1_000);

    expect(save).not.toHaveBeenCalled();
    expect(autosave.isPending()).toBe(false);
  });
});
