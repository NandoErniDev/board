import { fileBaseName } from "./format";

export type ExportKind = "png" | "svg" | "json";

export function exportFileName(name: string, kind: ExportKind): string {
  const base = fileBaseName(name);
  switch (kind) {
    case "png":
      return `${base}.png`;
    case "svg":
      return `${base}.svg`;
    case "json":
      return `${base}.board.json`;
  }
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  triggerDownload(url, filename);
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function downloadText(
  text: string,
  filename: string,
  mimeType = "text/plain;charset=utf-8",
): void {
  downloadBlob(new Blob([text], { type: mimeType }), filename);
}

function triggerDownload(url: string, filename: string): void {
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = "noopener";
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
}
