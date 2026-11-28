import { Dialog } from "./Dialog";

const TOOLS: Array<[string, string]> = [
  ["V", "Select"],
  ["H", "Pan"],
  ["R", "Rectangle"],
  ["D", "Diamond"],
  ["O", "Ellipse"],
  ["A", "Arrow"],
  ["L", "Line"],
  ["P", "Draw"],
  ["T", "Text"],
  ["E", "Eraser"],
];

const EDITING: Array<[string, string]> = [
  ["Ctrl / ⌘ Z", "Undo"],
  ["Ctrl / ⌘ ⇧ Z", "Redo"],
  ["Ctrl / ⌘ D", "Duplicate"],
  ["Ctrl / ⌘ G", "Group"],
  ["Ctrl / ⌘ ⇧ G", "Ungroup"],
  ["Ctrl / ⌘ A", "Select all"],
  ["Delete", "Delete selection"],
  ["Shift 1", "Zoom to fit"],
  ["Shift 2", "Zoom to selection"],
  ["Alt drag", "Duplicate while moving"],
  ["Ctrl / ⌘ S", "Save to this browser"],
  ["?", "This dialog"],
];

export function ShortcutsDialog({ onClose }: { onClose: () => void }) {
  return (
    <Dialog
      title="Keyboard shortcuts"
      description="The canvas keeps the shortcuts you already know. Ctrl (Windows/Linux) or ⌘ (macOS)."
      onClose={onClose}
      size="narrow"
    >
      <div className="shortcut-columns">
        <section>
          <h3 className="shortcut-heading">Tools</h3>
          <ul className="shortcut-list">
            {TOOLS.map(([keys, label]) => (
              <li key={keys}>
                <span>{label}</span>
                <kbd>{keys}</kbd>
              </li>
            ))}
          </ul>
        </section>
        <section>
          <h3 className="shortcut-heading">Editing & view</h3>
          <ul className="shortcut-list">
            {EDITING.map(([keys, label]) => (
              <li key={keys}>
                <span>{label}</span>
                <kbd>{keys}</kbd>
              </li>
            ))}
          </ul>
        </section>
      </div>
      <p className="shortcut-note">
        BOARD runs entirely in this browser — no account, no upload.{" "}
        <a href="https://naerdev.ch" target="_blank" rel="noreferrer noopener">
          naerdev.ch
        </a>
      </p>
    </Dialog>
  );
}
