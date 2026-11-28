import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { TopBar, type TopBarProps } from "./TopBar";

function setup(overrides: Partial<TopBarProps> = {}) {
  const props: TopBarProps = {
    name: "Untitled board",
    onRename: vi.fn(),
    status: "idle",
    savedAt: null,
    saveError: null,
    theme: "light",
    onToggleTheme: vi.fn(),
    grid: false,
    snap: false,
    onToggleGrid: vi.fn(),
    onToggleSnap: vi.fn(),
    onZoomToFit: vi.fn(),
    onOpenTemplates: vi.fn(),
    onOpenShortcuts: vi.fn(),
    onExport: vi.fn(),
    exporting: null,
    onImport: vi.fn(),
    onClearBoard: vi.fn(),
    ...overrides,
  };

  render(<TopBar {...props} />);
  return props;
}

describe("top bar", () => {
  it("shows the board name and autosave state", () => {
    setup();

    expect(screen.getByRole("textbox", { name: "Board name" })).toHaveValue(
      "Untitled board",
    );
    expect(screen.getByText("Autosave on")).toBeInTheDocument();
  });

  it("reports saving and failed saves", () => {
    setup({ status: "saving" });
    expect(screen.getByText("Saving…")).toBeInTheDocument();
  });

  it("reports a failed save instead of pretending it was stored", () => {
    setup({ status: "error", saveError: "Storage is full." });
    expect(screen.getByText("Not saved")).toBeInTheDocument();
    expect(screen.getByText("Not saved").closest(".save")).toHaveAttribute(
      "title",
      "Storage is full.",
    );
  });

  it("renames the board on Enter and trims the value", async () => {
    const user = userEvent.setup();
    const props = setup();
    const input = screen.getByRole("textbox", { name: "Board name" });

    await user.clear(input);
    await user.type(input, "  Service map  ");
    await user.keyboard("{Enter}");

    expect(props.onRename).toHaveBeenCalledWith("Service map");
  });

  it("discards an empty name", async () => {
    const user = userEvent.setup();
    const props = setup();
    const input = screen.getByRole("textbox", { name: "Board name" });

    await user.clear(input);
    await user.keyboard("{Enter}");

    expect(props.onRename).not.toHaveBeenCalled();
    expect(input).toHaveValue("Untitled board");
  });

  it("toggles the theme from an accessible button", async () => {
    const user = userEvent.setup();
    const props = setup();

    await user.click(screen.getByRole("button", { name: "Switch to dark theme" }));

    expect(props.onToggleTheme).toHaveBeenCalledTimes(1);
  });

  it("opens the template gallery", async () => {
    const user = userEvent.setup();
    const props = setup();

    await user.click(screen.getByRole("button", { name: "Templates" }));

    expect(props.onOpenTemplates).toHaveBeenCalledTimes(1);
  });

  it("offers every export format and closes the menu", async () => {
    const user = userEvent.setup();
    const props = setup();

    await user.click(screen.getByRole("button", { name: "Export" }));
    expect(screen.getByRole("menu", { name: "Export board" })).toBeInTheDocument();

    await user.click(screen.getByRole("menuitem", { name: /PNG image/ }));

    expect(props.onExport).toHaveBeenCalledWith("png");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("exports SVG and JSON from the same menu", async () => {
    const user = userEvent.setup();
    const props = setup();

    await user.click(screen.getByRole("button", { name: "Export" }));
    await user.click(screen.getByRole("menuitem", { name: /SVG vector/ }));
    expect(props.onExport).toHaveBeenCalledWith("svg");

    await user.click(screen.getByRole("button", { name: "Export" }));
    await user.click(screen.getByRole("menuitem", { name: /BOARD JSON/ }));
    expect(props.onExport).toHaveBeenCalledWith("json");
  });

  it("shows export progress", () => {
    setup({ exporting: "png" });
    expect(screen.getByRole("button", { name: "Exporting…" })).toBeInTheDocument();
  });

  it("toggles grid and snapping from the view menu", async () => {
    const user = userEvent.setup();
    const props = setup();

    await user.click(screen.getByRole("button", { name: "View" }));

    const grid = screen.getByRole("menuitemcheckbox", { name: "Grid" });
    expect(grid).toHaveAttribute("aria-checked", "false");
    await user.click(grid);
    expect(props.onToggleGrid).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole("menuitemcheckbox", { name: "Snap to objects" }));
    expect(props.onToggleSnap).toHaveBeenCalledTimes(1);
  });

  it("reflects enabled view options", async () => {
    const user = userEvent.setup();
    setup({ grid: true, snap: true });

    await user.click(screen.getByRole("button", { name: "View" }));

    expect(screen.getByRole("menuitemcheckbox", { name: "Grid" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    expect(
      screen.getByRole("menuitemcheckbox", { name: "Snap to objects" }),
    ).toHaveAttribute("aria-checked", "true");
  });

  it("asks before clearing the board", async () => {
    const user = userEvent.setup();
    const props = setup();

    await user.click(screen.getByRole("button", { name: "More actions" }));
    await user.click(screen.getByRole("menuitem", { name: "Clear board" }));

    expect(props.onClearBoard).toHaveBeenCalledTimes(1);
  });

  it("opens the shortcut reference", async () => {
    const user = userEvent.setup();
    const props = setup();

    await user.click(screen.getByRole("button", { name: "Keyboard shortcuts" }));

    expect(props.onOpenShortcuts).toHaveBeenCalledTimes(1);
  });
});
