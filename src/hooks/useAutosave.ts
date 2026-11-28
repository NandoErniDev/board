import { useCallback, useEffect, useRef, useState } from "react";
import type { BoardDocument } from "../lib/document";
import {
  createAutosave,
  type AutosaveStatus,
} from "../lib/storage";

export type UseAutosaveResult = {
  status: AutosaveStatus;
  savedAt: number | null;
  error: string | null;
  schedule: () => void;
  flush: () => void;
};

export type UseAutosaveOptions = {
  delay?: number;
  initialSavedAt?: number | null;
};

export function useAutosave(
  build: () => BoardDocument,
  options: UseAutosaveOptions = {},
): UseAutosaveResult {
  const [status, setStatus] = useState<AutosaveStatus>(
    options.initialSavedAt ? "saved" : "idle",
  );
  const [savedAt, setSavedAt] = useState<number | null>(
    options.initialSavedAt ?? null,
  );
  const [error, setError] = useState<string | null>(null);

  const buildRef = useRef(build);
  buildRef.current = build;

  const controllerRef = useRef<ReturnType<typeof createAutosave> | null>(null);

  if (!controllerRef.current) {
    controllerRef.current = createAutosave({
      delay: options.delay,
      build: () => buildRef.current(),
      onStatus: (next, details) => {
        setStatus(next);
        if (details?.savedAt) {
          setSavedAt(details.savedAt);
        }
        if (next === "error") {
          setError(details?.error ?? "Could not save this board.");
        }
        if (next === "saved") {
          setError(null);
        }
      },
    });
  }

  const controller = controllerRef.current;

  const schedule = useCallback(() => controller.schedule(), [controller]);
  const flush = useCallback(() => controller.flush(), [controller]);

  useEffect(() => {
    const flushNow = () => controller.flush();
    const onVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        flushNow();
      }
    };

    window.addEventListener("pagehide", flushNow);
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      window.removeEventListener("pagehide", flushNow);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      controller.flush();
    };
  }, [controller]);

  return { status, savedAt, error, schedule, flush };
}
