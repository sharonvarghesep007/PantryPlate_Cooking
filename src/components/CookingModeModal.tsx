import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, X } from 'lucide-react';
import type { RecipeStep } from '../types';
import { useWakeLock } from '../lib/useWakeLock';

interface CookingModeModalProps {
  title: string;
  steps: RecipeStep[];
  onClose: () => void;
  /** Unique id (the recipe slug) used to remember the current step. */
  storageKey?: string;
}

function stepStorageKey(id?: string) {
  return id ? `pantryplate_cook_step_${id}` : null;
}

function readSavedStep(id: string | undefined, total: number): number {
  const key = stepStorageKey(id);
  if (!key) return 0;
  try {
    const saved = Number(window.localStorage.getItem(key));
    return Number.isInteger(saved) && saved >= 0 && saved < total ? saved : 0;
  } catch {
    return 0;
  }
}

export function CookingModeModal({ title, steps, onClose, storageKey }: CookingModeModalProps) {
  const [stepIdx, setStepIdx] = useState(() => readSavedStep(storageKey, steps.length));
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const touchStartX = useRef<number | null>(null);
  const wakeStatus = useWakeLock(true);

  const currentStep = steps[stepIdx];
  const isFirst = stepIdx === 0;
  const isLast = stepIdx === steps.length - 1;
  const progressPct = Math.round(((stepIdx + 1) / steps.length) * 100);

  // Remember the step if the cook leaves and comes back.
  useEffect(() => {
    const key = stepStorageKey(storageKey);
    if (!key) return;
    try {
      window.localStorage.setItem(key, String(stepIdx));
    } catch {
      // storage unavailable: ignore
    }
  }, [stepIdx, storageKey]);

  const finish = () => {
    const key = stepStorageKey(storageKey);
    if (key) {
      try {
        window.localStorage.removeItem(key);
      } catch {
        // ignore
      }
    }
    onClose();
  };

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeBtnRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowRight' && !isLast) {
        e.preventDefault();
        setStepIdx((i) => Math.min(steps.length - 1, i + 1));
      } else if (e.key === 'ArrowLeft' && !isFirst) {
        e.preventDefault();
        setStepIdx((i) => Math.max(0, i - 1));
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isFirst, isLast, onClose, steps.length]);

  const onTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(dx) < 60) return;
    if (dx < 0) setStepIdx((i) => Math.min(steps.length - 1, i + 1));
    else setStepIdx((i) => Math.max(0, i - 1));
  };

  const wakeMessage =
    wakeStatus === 'active'
      ? 'Your screen will stay on while you cook.'
      : wakeStatus === 'unsupported'
        ? "Your browser can't keep the screen on. You may want to raise your screen timeout."
        : 'Screen lock is off right now.';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="cooking-mode-title"
      className="fixed inset-0 z-50 flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]"
    >
      {/* Top Bar */}
      <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 sm:px-8">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-4">
          <div>
            <p className="m-0 text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
              Cooking Mode &bull; Step {stepIdx + 1} of {steps.length}
            </p>
            <h2
              id="cooking-mode-title"
              className="m-0 text-lg font-bold text-[var(--text-primary)] sm:text-xl"
            >
              {title}
            </h2>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Exit cooking mode"
            className="inline-flex min-h-[48px] min-w-[48px] items-center justify-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 text-base font-bold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
            <span>Exit</span>
          </button>
        </div>

        {/* Progress bar */}
        <div className="mx-auto mt-3 h-2 max-w-3xl overflow-hidden rounded-full bg-[var(--bg-subtle)]">
          <div
            className="h-full rounded-full bg-[var(--accent-primary)] transition-all"
            style={{ width: `${progressPct}%` }}
          />
        </div>
        <p role="status" className="mx-auto mt-2 mb-0 max-w-3xl text-xs text-[var(--text-secondary)]">
          {wakeMessage}
        </p>
      </div>

      {/* Main Step Body (swipe left/right on touch screens) */}
      <div
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
        className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center px-6 py-8 sm:px-10"
      >
        <p className="mb-3 text-base font-bold text-[var(--accent-warm)]">
          Step {currentStep.stepNumber}
        </p>
        <p className="m-0 font-display text-2xl leading-relaxed font-semibold text-[var(--text-primary)] sm:text-4xl">
          {currentStep.text}
        </p>

        {currentStep.tip && (
          <div className="mt-6 rounded-2xl border border-[var(--border-subtle)] bg-[var(--accent-warm-soft)] p-5 text-[var(--text-primary)]">
            <p className="m-0 text-sm font-bold uppercase tracking-wide text-[var(--accent-warm-text)]">
              Helpful tip
            </p>
            <p className="mt-1 mb-0 text-base sm:text-lg">{currentStep.tip}</p>
          </div>
        )}
      </div>

      {/* Large Messy-Hands Controls */}
      <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-4 sm:px-8">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-4">
          <button
            type="button"
            disabled={isFirst}
            onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
            className="inline-flex min-h-[56px] flex-1 items-center justify-center gap-2 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-5 text-base font-bold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] disabled:cursor-not-allowed disabled:opacity-40 sm:text-lg"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
            <span>Previous</span>
          </button>

          {!isLast ? (
            <button
              type="button"
              onClick={() => setStepIdx((i) => Math.min(steps.length - 1, i + 1))}
              className="inline-flex min-h-[56px] flex-1 items-center justify-center gap-2 rounded-2xl bg-[var(--accent-primary)] px-5 text-base font-bold text-[var(--accent-primary-text)] hover:bg-[var(--accent-primary-hover)] sm:text-lg"
            >
              <span>Next Step</span>
              <ArrowRight className="h-5 w-5" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={finish}
              className="inline-flex min-h-[56px] flex-1 items-center justify-center gap-2 rounded-2xl bg-[var(--accent-primary)] px-5 text-base font-bold text-[var(--accent-primary-text)] hover:bg-[var(--accent-primary-hover)] sm:text-lg"
            >
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
              <span>Done Cooking</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}