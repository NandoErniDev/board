import { describe, expect, it } from "vitest";
import { exportFileName } from "./download";
import { fileBaseName, sanitizeName } from "./format";

describe("export file names", () => {
  it("builds safe names per export kind", () => {
    expect(exportFileName("Release pipeline", "png")).toBe("release-pipeline.png");
    expect(exportFileName("Release pipeline", "svg")).toBe("release-pipeline.svg");
    expect(exportFileName("Release pipeline", "json")).toBe(
      "release-pipeline.board.json",
    );
  });

  it("handles umlauts, punctuation and empty names", () => {
    expect(fileBaseName("Größen & Zahlen — Q4")).toBe("grossen-zahlen-q4");
    expect(exportFileName("???", "png")).toBe("board.png");
    expect(fileBaseName("  ")).toBe("board");
  });

  it("trims board names to a sane length", () => {
    const longName = "x".repeat(200);
    expect(sanitizeName(longName)).toHaveLength(80);
    expect(sanitizeName("  Two   spaces ")).toBe("Two spaces");
    expect(sanitizeName("   ")).toBe("Untitled board");
  });
});
