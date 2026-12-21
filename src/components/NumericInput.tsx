import React, { useEffect, useState } from 'react';

interface NumericInputProps {
  id?: string;
  value: number;
  onCommit: (next: number) => void;
  min?: number;
  max?: number;
  decimals?: number;
  step?: number | 'any';
  ariaLabel?: string;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}

function formatNum(val: number, decimals?: number): string {
  if (!Number.isFinite(val)) return '';
  return typeof decimals === 'number' ? val.toFixed(decimals) : String(val);
}

/**
 * Clearable numeric input that allows users to fully erase or edit text freely
 * without snapping back mid-keystroke. Commits clamped valid numbers on Enter/blur,
 * and cleanly restores the previous valid value if left empty or invalid on blur.
 */
export const NumericInput: React.FC<NumericInputProps> = ({
  id,
  value,
  onCommit,
  min,
  max,
  decimals,
  step = 'any',
  ariaLabel,
  placeholder,
  disabled = false,
  className = '',
}) => {
  const [focused, setFocused] = useState(false);
  const [draft, setDraft] = useState(() => formatNum(value, decimals));

  useEffect(() => {
    if (!focused) {
      setDraft(formatNum(value, decimals));
    }
  }, [value, decimals, focused]);

  const commit = () => {
    const trimmed = draft.trim();
    if (trimmed === '' || trimmed === '-' || trimmed === '.' || trimmed === '-.') {
      setDraft(formatNum(value, decimals));
      return;
    }
    const parsed = Number.parseFloat(trimmed);
    if (!Number.isFinite(parsed)) {
      setDraft(formatNum(value, decimals));
      return;
    }
    let next = parsed;
    if (typeof min === 'number') next = Math.max(min, next);
    if (typeof max === 'number') next = Math.min(max, next);
    if (typeof decimals === 'number') {
      const factor = Math.pow(10, decimals);
      next = Math.round(next * factor) / factor;
    }
    setDraft(formatNum(next, decimals));
    if (next !== value) {
      onCommit(next);
    }
  };

  return (
    <input
      id={id}
      type="text"
      inputMode="decimal"
      aria-label={ariaLabel}
      placeholder={placeholder}
      disabled={disabled}
      data-step={step}
      value={draft}
      onFocus={() => setFocused(true)}
      onChange={(e) => {
        const raw = e.target.value;
        // Allow empty string, optional leading minus, digits, and single decimal point
        if (/^-?\d*\.?\d*$/.test(raw)) {
          setDraft(raw);
        }
      }}
      onBlur={() => {
        setFocused(false);
        commit();
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          commit();
          (e.currentTarget as HTMLInputElement).blur();
        } else if (e.key === 'Escape') {
          setDraft(formatNum(value, decimals));
          (e.currentTarget as HTMLInputElement).blur();
        }
      }}
      className={className}
    />
  );
};
