import { parseDocument, serializeDocument, type BoardDocument } from "./document";

export const DOCUMENT_KEY = "board:document:v1";
export const THEME_KEY = "board:theme";
export const AUTOSAVE_DELAY = 700;

export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export type SaveOutcome =
  | { ok: true; savedAt: number }
  | { ok: false; error: string };

export type AutosaveStatus = "idle" | "saving" | "saved" | "error";

/** localStorage can be blocked (private mode, CSP); never throw on access. */
export function getBrowserStorage(): KeyValueStore | null {
  try {
    const storage = window.localStorage;
    const probe = "board:probe";
    storage.setItem(probe, "1");
    storage.removeItem(probe);
    return storage;
  } catch {
    return null;
  }
}

export function loadStoredDocument(
  storage: KeyValueStore | null = getBrowserStorage(),
): BoardDocument | null {
  if (!storage) {
    return null;
  }
  try {
    const raw = storage.getItem(DOCUMENT_KEY);
    if (!raw) {
      return null;
    }
    const result = parseDocument(raw);
    return result.ok ? result.document : null;
  } catch {
    return null;
  }
}

export function storeDocument(
  document: BoardDocument,
  storage: KeyValueStore | null = getBrowserStorage(),
): SaveOutcome {
  if (!storage) {
    return {
      ok: false,
      error: "Local storage is unavailable. Export a JSON backup instead.",
    };
  }

  try {
    storage.setItem(DOCUMENT_KEY, serializeDocument(document));
    return { ok: true, savedAt: document.updatedAt };
  } catch (error) {
    const quotaExceeded =
      typeof DOMException !== "undefined" &&
      error instanceof DOMException &&
      (error.name === "QuotaExceededError" ||
        error.name === "NS_ERROR_DOM_QUOTA_REACHED");
    return {
      ok: false,
      error: quotaExceeded
        ? "This board is too large for local storage. Export a JSON backup."
        : "Could not save to local storage.",
    };
  }
}

export function readStoredTheme(
  storage: KeyValueStore | null = getBrowserStorage(),
): "light" | "dark" | null {
  try {
    const value = storage?.getItem(THEME_KEY);
    return value === "light" || value === "dark" ? value : null;
  } catch {
    return null;
  }
}

export function storeTheme(
  theme: "light" | "dark",
  storage: KeyValueStore | null = getBrowserStorage(),
): void {
  try {
    storage?.setItem(THEME_KEY, theme);
  } catch {
    /* a blocked storage should not break theming */
  }
}

export type AutosaveOptions = {
  build: () => BoardDocument;
  save?: (document: BoardDocument) => SaveOutcome;
  delay?: number;
  onStatus?: (
    status: AutosaveStatus,
    details?: { savedAt?: number; error?: string },
  ) => void;
  timers?: {
    set: (callback: () => void, ms: number) => ReturnType<typeof setTimeout>;
    clear: (handle: ReturnType<typeof setTimeout>) => void;
  };
};

export type AutosaveController = {
  schedule: () => void;
  flush: () => void;
  cancel: () => void;
  isPending: () => boolean;
};

/**
 * A small debounced writer. Every edit only reports "saving"; the document is
 * written once the burst of edits settles, or immediately on flush/pagehide.
 */
export function createAutosave(options: AutosaveOptions): AutosaveController {
  const delay = options.delay ?? AUTOSAVE_DELAY;
  const save = options.save ?? ((document: BoardDocument) => storeDocument(document));
  const timers = options.timers ?? {
    set: (callback: () => void, ms: number) => setTimeout(callback, ms),
    clear: (handle: ReturnType<typeof setTimeout>) => clearTimeout(handle),
  };

  let timer: ReturnType<typeof setTimeout> | null = null;
  let pending = false;

  const clearTimer = () => {
    if (timer !== null) {
      timers.clear(timer);
      timer = null;
    }
  };

  const flush = () => {
    if (!pending) {
      return;
    }
    pending = false;
    clearTimer();

    let document: BoardDocument;
    try {
      document = options.build();
    } catch {
      options.onStatus?.("error", {
        error: "Could not prepare this board for saving.",
      });
      return;
    }

    const result = save(document);
    if (result.ok) {
      options.onStatus?.("saved", { savedAt: result.savedAt });
    } else {
      options.onStatus?.("error", { error: result.error });
    }
  };

  const schedule = () => {
    pending = true;
    options.onStatus?.("saving");
    clearTimer();
    timer = timers.set(flush, delay);
  };

  const cancel = () => {
    pending = false;
    clearTimer();
  };

  return { schedule, flush, cancel, isPending: () => pending };
}
