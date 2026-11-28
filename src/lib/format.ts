export const DOCUMENT_FORMAT = "board.naerdev.ch";
export const DOCUMENT_VERSION = 1;
export const MAX_ELEMENTS = 20000;
export const DEFAULT_DOCUMENT_NAME = "Untitled board";
export const MAX_NAME_LENGTH = 80;

/** Collapses whitespace, trims and caps the board name. */
export function sanitizeName(value: string): string {
  const cleaned = value.replace(/\s+/g, " ").trim().slice(0, MAX_NAME_LENGTH);
  return cleaned || DEFAULT_DOCUMENT_NAME;
}

/** Turns a board name into a safe, readable file name stem. */
export function fileBaseName(name: string): string {
  const slug = name
    .replace(/ß/g, "ss")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/g, "");
  return slug || "board";
}
