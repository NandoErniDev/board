import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { TEMPLATES } from "../lib/templates";
import { TemplateDialog } from "./TemplateDialog";

describe("template gallery", () => {
  it("lists every starter with its category", () => {
    render(<TemplateDialog onSelect={vi.fn()} onClose={vi.fn()} />);

    for (const template of TEMPLATES) {
      const card = screen.getByRole("button", { name: new RegExp(template.name) });
      expect(card).toBeInTheDocument();
      expect(card).toHaveTextContent(template.category);
    }
  });

  it("loads the chosen template", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(<TemplateDialog onSelect={onSelect} onClose={vi.fn()} />);

    await user.click(
      screen.getByRole("button", { name: /Service architecture/ }),
    );

    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect.mock.calls[0][0]).toMatchObject({
      id: "service-architecture",
      name: "Service architecture",
    });
  });

  it("closes with Escape and keeps focus inside the dialog", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<TemplateDialog onSelect={vi.fn()} onClose={onClose} />);

    expect(screen.getByRole("dialog")).toHaveFocus();

    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("describes that a template replaces the canvas", () => {
    render(<TemplateDialog onSelect={vi.fn()} onClose={vi.fn()} />);
    expect(
      screen.getByText(/Loading one replaces what is on the canvas/),
    ).toBeInTheDocument();
  });
});
