import { useCallback, useState } from 'react';

export interface TourProgress {
  done: boolean;
  step: number;
}

const key = (route: string) => `mmc-tour:${route}`;

export function loadProgress(route: string): TourProgress | null {
  try {
    const raw = localStorage.getItem(key(route));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as TourProgress;
    if (typeof parsed?.done !== 'boolean' || typeof parsed?.step !== 'number') return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveProgress(route: string, progress: TourProgress) {
  try {
    localStorage.setItem(key(route), JSON.stringify(progress));
  } catch {
    /* ignore */
  }
}

export function useTour(route: string, totalSteps: number) {
  const [progress, setProgress] = useState<TourProgress>(() => {
    const p = loadProgress(route);
    return p ?? { done: false, step: 0 };
  });
  const isDone = progress.done;

  const markDone = useCallback(
    (step?: number) => {
      const next: TourProgress = { done: true, step: step ?? progress.step };
      setProgress(next);
      saveProgress(route, next);
    },
    [route, progress.step]
  );

  const next = useCallback(() => {
    setProgress((prev) => {
      const nextStep = prev.step + 1;
      if (nextStep >= totalSteps) {
        const done = { done: true, step: totalSteps - 1 };
        saveProgress(route, done);
        return done;
      }
      const np = { done: false, step: nextStep };
      saveProgress(route, np);
      return np;
    });
  }, [route, totalSteps]);

  const prev = useCallback(() => {
    setProgress((prev) => {
      const nextStep = Math.max(0, prev.step - 1);
      const np = { ...prev, step: nextStep };
      saveProgress(route, np);
      return np;
    });
  }, [route]);

  const reset = useCallback(() => {
    const np = { done: false, step: 0 };
    setProgress(np);
    saveProgress(route, np);
  }, [route]);

  return { progress, isDone, markDone, next, prev, reset, currentStep: progress.step };
}
