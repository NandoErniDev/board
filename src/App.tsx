import { useCallback, useEffect, useRef, useState } from "react";
import {
  Excalidraw,
  convertToExcalidrawElements,
  exportToBlob,
  exportToSvg,
} from "@excalidraw/excalidraw";
import "@excalidraw/excalidraw/index.css";
import type {
  AppState,
  BinaryFiles,
  ExcalidrawImperativeAPI,
  ExcalidrawInitialDataState,
  UIOptions,
} from "@excalidraw/excalidraw/types";
import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import type { ExcalidrawElementSkeleton } from "@excalidraw/excalidraw/data/transform";
import { ConfirmDialog } from "./components/ConfirmDialog";
import { ShortcutsDialog } from "./components/ShortcutsDialog";
import { TemplateDialog } from "./components/TemplateDialog";
import { TopBar } from "./components/TopBar";
import { useAutosave } from "./hooks/useAutosave";
import {
  buildDocument,
  countVisibleElements,
  parseDocument,
  serializeDocument,
  type BoardDocument,
  type BoardElement,
  type BoardSettings,
  type BoardView,
} from "./lib/document";
import {
  downloadBlob,
  downloadText,
  exportFileName,
  type ExportKind,
} from "./lib/download";
import {
  DEFAULT_DOCUMENT_NAME,
  sanitizeName,
} from "./lib/format";
import { toSkeleton } from "./lib/scene";
import {
  getBrowserStorage,
  loadStoredDocument,
  readStoredTheme,
  storeTheme,
} from "./lib/storage";
import { TEMPLATES, type TemplateDefinition } from "./lib/templates";

type BootState = {
  storageAvailable: boolean;
  stored: BoardDocument | null;
  theme: "light" | "dark";
};

function readBootState(): BootState {
  const storage = getBrowserStorage();
  const stored = loadStoredDocument(storage);
  const storedTheme = readStoredTheme(storage);
  const prefersDark =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-color-scheme: dark)").matches;

  return {
    storageAvailable: storage !== null,
    stored,
    theme: storedTheme ?? (prefersDark ? "dark" : "light"),
  };
}

const boot = readBootState();

const UI_OPTIONS: Partial<UIOptions> = {
  canvasActions: {
    changeViewBackgroundColor: true,
    clearCanvas: false,
    export: false,
    loadScene: false,
    saveToActiveFile: false,
    toggleTheme: null,
    saveAsImage: false,
  },
  tools: { image: true },
};

function initialDataFrom(document: BoardDocument | null): ExcalidrawInitialDataState {
  if (!document) {
    return { elements: [], appState: {} };
  }

  return {
    elements: document.elements as unknown as ExcalidrawElement[],
    appState: document.view
      ? {
          scrollX: document.view.scrollX,
          scrollY: document.view.scrollY,
          zoom: { value: document.view.zoom } as AppState["zoom"],
        }
      : {},
    files: document.files as unknown as BinaryFiles,
  };
}

type SceneState = {
  elements: readonly BoardElement[];
  files: Record<string, unknown>;
  view?: BoardView;
};

type Toast = { message: string; tone: "info" | "error" };

export function App() {
  const [initialDocument] = useState(() => boot.stored);
  const [initialData] = useState(() => initialDataFrom(boot.stored));
  const [theme, setTheme] = useState<"light" | "dark">(boot.theme);
  const [documentName, setDocumentName] = useState(
    initialDocument?.name ?? DEFAULT_DOCUMENT_NAME,
  );
  const [settings, setSettings] = useState<BoardSettings>(
    initialDocument?.settings ?? { grid: false, snap: false },
  );
  const [isEmpty, setIsEmpty] = useState(
    countVisibleElements(initialDocument?.elements ?? []) === 0,
  );
  const [welcomeDismissed, setWelcomeDismissed] = useState(false);
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [exporting, setExporting] = useState<ExportKind | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);

  const apiRef = useRef<ExcalidrawImperativeAPI | null>(null);
  const nameRef = useRef(documentName);
  const settingsRef = useRef(settings);
  const createdAtRef = useRef(initialDocument?.createdAt ?? Date.now());
  const sceneRef = useRef<SceneState>({
    elements: initialDocument?.elements ?? [],
    files: initialDocument?.files ?? {},
    view: initialDocument?.view,
  });
  const toastTimerRef = useRef<number | undefined>(undefined);

  const notify = useCallback((message: string, tone: Toast["tone"] = "info") => {
    setToast({ message, tone });
    window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 4200);
  }, []);

  useEffect(() => () => window.clearTimeout(toastTimerRef.current), []);

  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    storeTheme(theme);
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (meta) {
      meta.content = theme === "dark" ? "#0e0f12" : "#fbfbfc";
    }
  }, [theme]);

  useEffect(() => {
    document.title =
      documentName === DEFAULT_DOCUMENT_NAME
        ? "BOARD — naerdev.ch"
        : `${documentName} — BOARD`;
  }, [documentName]);

  const buildSnapshot = useCallback(
    () =>
      buildDocument({
        name: nameRef.current,
        elements: sceneRef.current.elements as BoardElement[],
        files: sceneRef.current.files,
        settings: settingsRef.current,
        view: sceneRef.current.view,
        createdAt: createdAtRef.current,
      }),
    [],
  );

  const { status, savedAt, error: saveError, schedule, flush } = useAutosave(
    buildSnapshot,
    { initialSavedAt: initialDocument?.updatedAt ?? null },
  );

  const handleChange = useCallback(
    (
      elements: readonly ExcalidrawElement[],
      appState: AppState,
      files: BinaryFiles,
    ) => {
      sceneRef.current = {
        elements: elements as unknown as BoardElement[],
        files: files as unknown as Record<string, unknown>,
        view: {
          scrollX: appState.scrollX,
          scrollY: appState.scrollY,
          zoom: appState.zoom.value,
        },
      };

      const hasContent = elements.some((element) => !element.isDeleted);
      setIsEmpty((previous) => (previous === !hasContent ? previous : !hasContent));
      schedule();
    },
    [schedule],
  );

  const handleApi = useCallback((api: ExcalidrawImperativeAPI) => {
    apiRef.current = api;
  }, []);

  const renameBoard = useCallback(
    (next: string) => {
      const clean = sanitizeName(next);
      setDocumentName(clean);
      nameRef.current = clean;
      schedule();
    },
    [schedule],
  );

  const updateSettings = useCallback(
    (patch: Partial<BoardSettings>) => {
      const next = { ...settingsRef.current, ...patch };
      settingsRef.current = next;
      setSettings(next);
      schedule();
    },
    [schedule],
  );

  const zoomToFit = useCallback(() => {
    const api = apiRef.current;
    if (!api) {
      return;
    }
    const elements = api.getSceneElements().filter((element) => !element.isDeleted);
    if (elements.length === 0) {
      return;
    }
    api.scrollToContent(elements, {
      fitToContent: true,
      animate: false,
      viewportZoomFactor: 0.85,
    });
  }, []);

  const applyTemplate = useCallback(
    (template: TemplateDefinition) => {
      const api = apiRef.current;
      const skeleton = toSkeleton(template.scene) as unknown as ExcalidrawElementSkeleton[];
      const elements = convertToExcalidrawElements(skeleton, {
        regenerateIds: true,
      });

      if (api) {
        api.updateScene({
          elements,
          appState: {
            ...api.getAppState(),
            selectedElementIds: {},
            selectedGroupIds: {},
          },
        });
        api.history.clear();
        api.scrollToContent(elements, {
          fitToContent: true,
          animate: false,
          viewportZoomFactor: 0.75,
        });
      }

      sceneRef.current = {
        elements: elements as unknown as BoardElement[],
        files: {},
        view: sceneRef.current.view,
      };
      setDocumentName(template.name);
      nameRef.current = template.name;
      updateSettings({ grid: false });
      setTemplatesOpen(false);
      setWelcomeDismissed(true);
      setIsEmpty(false);
      schedule();
      notify(`Loaded “${template.name}”`);
    },
    [notify, schedule, updateSettings],
  );

  const importFile = useCallback(
    async (file: File) => {
      try {
        const text = await file.text();
        const fallbackName = file.name.replace(/\.(board\.)?(json|excalidraw)$/i, "");
        const result = parseDocument(text, { fallbackName });

        if (!result.ok) {
          notify(result.error, "error");
          return;
        }

        const imported = result.document;
        const api = apiRef.current;

        if (api) {
          const fileValues = Object.values(imported.files);
          if (fileValues.length > 0) {
            api.addFiles(
              fileValues as unknown as Parameters<ExcalidrawImperativeAPI["addFiles"]>[0],
            );
          }
          api.updateScene({
            elements: imported.elements as unknown as ExcalidrawElement[],
            appState: {
              ...api.getAppState(),
              selectedElementIds: {},
              selectedGroupIds: {},
              ...(imported.view
                ? {
                    scrollX: imported.view.scrollX,
                    scrollY: imported.view.scrollY,
                    zoom: { value: imported.view.zoom } as AppState["zoom"],
                  }
                : {}),
            },
          });
          api.history.clear();
          if (!imported.view && api.getSceneElements().length > 0) {
            api.scrollToContent(api.getSceneElements(), {
              fitToContent: true,
              animate: false,
              viewportZoomFactor: 0.8,
            });
          }
        }

        sceneRef.current = {
          elements: imported.elements,
          files: imported.files,
          view: imported.view,
        };
        createdAtRef.current = imported.createdAt;
        setDocumentName(imported.name);
        nameRef.current = imported.name;
        settingsRef.current = imported.settings;
        setSettings(imported.settings);
        setIsEmpty(countVisibleElements(imported.elements) === 0);
        setWelcomeDismissed(true);
        schedule();
        notify(
          result.warnings.length > 0
            ? `Imported “${imported.name}”. ${result.warnings[0]}`
            : `Imported “${imported.name}”`,
        );
      } catch {
        notify("Could not read that file.", "error");
      }
    },
    [notify, schedule],
  );

  const clearBoard = useCallback(() => {
    const api = apiRef.current;
    if (api) {
      api.updateScene({
        elements: [],
        appState: {
          ...api.getAppState(),
          selectedElementIds: {},
          selectedGroupIds: {},
        },
      });
      api.history.clear();
    }
    sceneRef.current = { elements: [], files: {}, view: sceneRef.current.view };
    createdAtRef.current = Date.now();
    setDocumentName(DEFAULT_DOCUMENT_NAME);
    nameRef.current = DEFAULT_DOCUMENT_NAME;
    setWelcomeDismissed(false);
    setIsEmpty(true);
    setConfirmClear(false);
    schedule();
    notify("Canvas cleared");
  }, [notify, schedule]);

  const exportBoard = useCallback(
    async (kind: ExportKind) => {
      const api = apiRef.current;
      if (!api || exporting) {
        return;
      }

      const elements = api.getSceneElements().filter((element) => !element.isDeleted);
      if (elements.length === 0) {
        notify("Nothing to export yet — add a shape or load a template.", "error");
        return;
      }

      setExporting(kind);

      try {
        if (kind === "json") {
          downloadText(
            serializeDocument(buildSnapshot()),
            exportFileName(documentName, "json"),
            "application/json;charset=utf-8",
          );
          notify("BOARD JSON saved");
        } else if (kind === "png") {
          const appState = api.getAppState();
          const blob = await exportToBlob({
            elements,
            appState: {
              ...appState,
              exportBackground: true,
              exportWithDarkMode: theme === "dark",
              exportScale: 2,
            },
            files: api.getFiles(),
            mimeType: "image/png",
            exportPadding: 24,
          });
          downloadBlob(blob, exportFileName(documentName, "png"));
          notify("PNG exported at 2×");
        } else {
          const appState = api.getAppState();
          const svg = await exportToSvg({
            elements,
            appState: {
              ...appState,
              exportBackground: true,
              exportWithDarkMode: theme === "dark",
            },
            files: api.getFiles(),
            exportPadding: 24,
          });
          const markup = `<?xml version="1.0" encoding="UTF-8"?>\n${new XMLSerializer().serializeToString(svg)}`;
          downloadText(
            markup,
            exportFileName(documentName, "svg"),
            "image/svg+xml;charset=utf-8",
          );
          notify("SVG exported");
        }
      } catch (error) {
        console.error("Export failed", error);
        notify("Export failed. Try again.", "error");
      } finally {
        setExporting(null);
      }
    },
    [buildSnapshot, documentName, exporting, notify, theme],
  );

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing =
        target !== null &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable);

      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        flush();
        notify("Saved to this browser");
        return;
      }

      if (!typing && !event.metaKey && !event.ctrlKey && !event.altKey) {
        if (event.key === "?" || (event.shiftKey && event.key === "/")) {
          event.preventDefault();
          setShortcutsOpen((open) => !open);
        }
        if (event.key === "Escape") {
          setShortcutsOpen(false);
          setTemplatesOpen(false);
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [flush, notify]);

  const showWelcome =
    isEmpty && !welcomeDismissed && !templatesOpen && !shortcutsOpen;

  return (
    <div className="board-shell">
      <TopBar
        name={documentName}
        onRename={renameBoard}
        status={status}
        savedAt={savedAt}
        saveError={saveError}
        theme={theme}
        onToggleTheme={() =>
          setTheme((current) => (current === "dark" ? "light" : "dark"))
        }
        grid={settings.grid}
        snap={settings.snap}
        onToggleGrid={() => updateSettings({ grid: !settingsRef.current.grid })}
        onToggleSnap={() => updateSettings({ snap: !settingsRef.current.snap })}
        onZoomToFit={zoomToFit}
        onOpenTemplates={() => setTemplatesOpen(true)}
        onOpenShortcuts={() => setShortcutsOpen(true)}
        onExport={exportBoard}
        exporting={exporting}
        onImport={importFile}
        onClearBoard={() => setConfirmClear(true)}
      />

      {!boot.storageAvailable ? (
        <div className="banner" role="alert">
          This browser blocks local storage, so autosave will not work. Export a JSON
          backup to keep your diagram.
        </div>
      ) : null}

      <main className={`canvas${isEmpty ? " is-empty" : ""}`}>
        <Excalidraw
          excalidrawAPI={handleApi}
          initialData={initialData}
          theme={theme}
          name={documentName}
          langCode="en"
          gridModeEnabled={settings.grid}
          objectsSnapModeEnabled={settings.snap}
          onChange={handleChange}
          UIOptions={UI_OPTIONS}
        />

        {showWelcome ? (
          <div className="welcome">
            <section className="welcome-card" aria-label="Welcome to BOARD">
              <p className="welcome-eyebrow">Local-first whiteboard</p>
              <h1 className="welcome-title">Think in shapes.</h1>
              <p className="welcome-lede">
                Flowcharts, service maps, network plans, UML and schema sketches on one
                infinite canvas. Everything autosaves in this browser.
              </p>
              <div className="welcome-templates">
                {TEMPLATES.slice(0, 3).map((template) => (
                  <button
                    key={template.id}
                    type="button"
                    className="welcome-template"
                    onClick={() => applyTemplate(template)}
                  >
                    <span className="welcome-template-name">{template.name}</span>
                    <span className="welcome-template-category">{template.category}</span>
                  </button>
                ))}
              </div>
              <div className="welcome-actions">
                <button
                  type="button"
                  className="btn primary"
                  onClick={() => setTemplatesOpen(true)}
                >
                  Browse all templates
                </button>
                <button
                  type="button"
                  className="btn ghost"
                  onClick={() => setWelcomeDismissed(true)}
                >
                  Start from scratch
                </button>
              </div>
              <p className="welcome-hint">
                Pick a tool on the left, or press <kbd>?</kbd> for every shortcut.
              </p>
            </section>
          </div>
        ) : null}
      </main>

      {templatesOpen ? (
        <TemplateDialog
          onSelect={applyTemplate}
          onClose={() => setTemplatesOpen(false)}
        />
      ) : null}

      {shortcutsOpen ? (
        <ShortcutsDialog onClose={() => setShortcutsOpen(false)} />
      ) : null}

      {confirmClear ? (
        <ConfirmDialog
          title="Clear the board?"
          message="Every element on this canvas will be removed. Your current board is replaced on the next save, so export a JSON backup first if you want to keep it."
          confirmLabel="Clear board"
          onConfirm={clearBoard}
          onCancel={() => setConfirmClear(false)}
        />
      ) : null}

      {toast ? (
        <div className={`toast${toast.tone === "error" ? " is-error" : ""}`} role="status">
          {toast.message}
        </div>
      ) : null}
    </div>
  );
}
