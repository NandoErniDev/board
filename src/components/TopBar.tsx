import { useEffect, useRef, useState } from "react";
import type { ExportKind } from "../lib/download";
import type { AutosaveStatus } from "../lib/storage";
import { Icon } from "./Icon";
import { MenuItem, MenuLabel, MenuSeparator, Popover } from "./Menu";

export type TopBarProps = {
  name: string;
  onRename: (name: string) => void;
  status: AutosaveStatus;
  savedAt: number | null;
  saveError: string | null;
  theme: "light" | "dark";
  onToggleTheme: () => void;
  grid: boolean;
  snap: boolean;
  onToggleGrid: () => void;
  onToggleSnap: () => void;
  onZoomToFit: () => void;
  onOpenTemplates: () => void;
  onOpenShortcuts: () => void;
  onExport: (kind: ExportKind) => void;
  exporting: ExportKind | null;
  onImport: (file: File) => void;
  onClearBoard: () => void;
};

function formatSavedAt(savedAt: number | null): string {
  if (!savedAt) {
    return "Autosave on";
  }
  const date = new Date(savedAt);
  const hours = date.getHours().toString().padStart(2, "0");
  const minutes = date.getMinutes().toString().padStart(2, "0");
  return `Saved ${hours}:${minutes}`;
}

export function TopBar(props: TopBarProps) {
  const [draft, setDraft] = useState(props.name);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setDraft(props.name);
  }, [props.name]);

  const commitName = () => {
    const next = draft.trim();
    if (next && next !== props.name) {
      props.onRename(next);
    } else if (!next) {
      setDraft(props.name);
    }
  };

  const statusLabel =
    props.status === "saving"
      ? "Saving…"
      : props.status === "error"
        ? "Not saved"
        : formatSavedAt(props.savedAt);

  return (
    <header className="topbar">
      <div className="brand">
        <span className="brand-mark" aria-hidden="true">
          <Icon name="logo" size={15} />
        </span>
        <span className="brand-name">Board</span>
      </div>

      <div className="doc">
        <input
          className="doc-name"
          aria-label="Board name"
          value={draft}
          maxLength={80}
          spellCheck={false}
          autoComplete="off"
          onChange={(event) => setDraft(event.target.value)}
          onBlur={commitName}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.currentTarget.blur();
            }
            if (event.key === "Escape") {
              setDraft(props.name);
              event.currentTarget.blur();
            }
          }}
        />
        <span
          className="save"
          data-status={props.status}
          title={props.saveError ?? "This board is stored in your browser"}
        >
          <span className="save-dot" aria-hidden="true" />
          <span>{statusLabel}</span>
        </span>
      </div>

      <div className="actions">
        <button type="button" className="btn outline" onClick={props.onOpenTemplates}>
          <Icon name="template" />
          <span className="label">Templates</span>
        </button>

        <Popover label="View options" icon={<Icon name="grid" />} text="View">
          {({ close }) => (
            <>
              <MenuLabel>Canvas</MenuLabel>
              <MenuItem label="Grid" checked={props.grid} onSelect={props.onToggleGrid} />
              <MenuItem
                label="Snap to objects"
                checked={props.snap}
                onSelect={props.onToggleSnap}
              />
              <MenuSeparator />
              <MenuItem
                label="Zoom to fit"
                hint="Shift 1"
                icon={<Icon name="fit" />}
                onSelect={() => {
                  close();
                  props.onZoomToFit();
                }}
              />
            </>
          )}
        </Popover>

        <span className="divider" aria-hidden="true" />

        <button
          type="button"
          className="btn icon"
          aria-label={
            props.theme === "dark" ? "Switch to light theme" : "Switch to dark theme"
          }
          title={props.theme === "dark" ? "Light theme" : "Dark theme"}
          onClick={props.onToggleTheme}
        >
          <Icon name={props.theme === "dark" ? "sun" : "moon"} />
        </button>

        <button
          type="button"
          className="btn icon"
          aria-label="Keyboard shortcuts"
          title="Keyboard shortcuts (?)"
          onClick={props.onOpenShortcuts}
        >
          <Icon name="help" />
        </button>

        <Popover label="More actions" icon={<Icon name="more" />} className="icon">
          {({ close }) => (
            <>
              <MenuItem
                label="Import JSON…"
                icon={<Icon name="import" />}
                onSelect={() => {
                  close();
                  fileInputRef.current?.click();
                }}
              />
              <MenuItem
                label="Keyboard shortcuts"
                kbd="?"
                icon={<Icon name="help" />}
                onSelect={() => {
                  close();
                  props.onOpenShortcuts();
                }}
              />
              <MenuSeparator />
              <MenuItem
                label="Clear board"
                danger
                icon={<Icon name="trash" />}
                onSelect={() => {
                  close();
                  props.onClearBoard();
                }}
              />
            </>
          )}
        </Popover>

        <Popover
          label="Export board"
          icon={<Icon name="export" />}
          text={props.exporting ? "Exporting…" : "Export"}
          className="primary"
        >
          {({ close }) => (
            <>
              <MenuLabel>Export</MenuLabel>
              <MenuItem
                label="PNG image"
                hint="2×"
                icon={<Icon name="box" />}
                onSelect={() => {
                  close();
                  props.onExport("png");
                }}
              />
              <MenuItem
                label="SVG vector"
                icon={<Icon name="file" />}
                onSelect={() => {
                  close();
                  props.onExport("svg");
                }}
              />
              <MenuSeparator />
              <MenuItem
                label="BOARD JSON"
                hint="editable"
                icon={<Icon name="file" />}
                onSelect={() => {
                  close();
                  props.onExport("json");
                }}
              />
            </>
          )}
        </Popover>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept=".json,.excalidraw,application/json"
        className="visually-hidden"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) {
            props.onImport(file);
          }
          event.target.value = "";
        }}
      />
    </header>
  );
}
