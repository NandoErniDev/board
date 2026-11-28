import { useEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "./Icon";

export function Popover({
  label,
  icon,
  text,
  className,
  align = "end",
  children,
}: {
  label: string;
  icon?: ReactNode;
  text?: string;
  className?: string;
  align?: "start" | "end";
  children: (api: { close: () => void }) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) {
      return;
    }

    const onPointerDown = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div className="popover" ref={rootRef}>
      <button
        type="button"
        className={`btn ${className ?? ""}`.trim()}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={text ? undefined : label}
        title={label}
        onClick={() => setOpen((value) => !value)}
      >
        {icon}
        {text ? <span className="label">{text}</span> : null}
        <Icon name="chevron" size={12} className="caret" />
      </button>
      {open ? (
        <div
          className="popover-panel"
          role="menu"
          aria-label={label}
          style={align === "start" ? { left: 0, right: "auto" } : undefined}
        >
          {children({ close: () => setOpen(false) })}
        </div>
      ) : null}
    </div>
  );
}

export function MenuItem({
  label,
  hint,
  kbd,
  icon,
  checked,
  danger,
  onSelect,
}: {
  label: string;
  hint?: string;
  kbd?: string;
  icon?: ReactNode;
  checked?: boolean;
  danger?: boolean;
  onSelect: () => void;
}) {
  const checkable = checked !== undefined;

  return (
    <button
      type="button"
      role={checkable ? "menuitemcheckbox" : "menuitem"}
      aria-checked={checkable ? checked : undefined}
      className={`menu-item${danger ? " danger" : ""}`.trim()}
      onClick={onSelect}
    >
      <span className="menu-icon" aria-hidden="true">
        {checkable ? (
          <span className={checked ? "check is-on" : "check"}>
            <Icon name="check" size={14} />
          </span>
        ) : (
          (icon ?? null)
        )}
      </span>
      <span className="menu-text">{label}</span>
      {hint ? <span className="hint">{hint}</span> : null}
      {kbd ? <kbd className="menu-kbd">{kbd}</kbd> : null}
    </button>
  );
}

export function MenuLabel({ children }: { children: ReactNode }) {
  return <div className="menu-label">{children}</div>;
}

export function MenuSeparator() {
  return <div className="menu-separator" role="separator" />;
}
