'use client';

import * as React from 'react';

export interface FloatingFieldProps {
  id: string;
  name?: string;
  label: string;
  type?: React.HTMLInputTypeAttribute;
  inputMode?: React.HTMLAttributes<HTMLInputElement>['inputMode'];
  autoComplete?: string;
  autoCapitalize?: string;
  spellCheck?: boolean;
  required?: boolean;
  value: string;
  onChange: (value: string) => void;
  onFocus?: () => void;
  inputRef?: React.RefObject<HTMLInputElement | null>;
  hasError?: boolean;
  describedById?: string;
  disabled?: boolean;
  startIcon?: React.ReactNode;
  endAdornment?: React.ReactNode;
}

/**
 * Input dengan label mengambang yang selalu terlihat dan indikator fokus/error yang jelas.
 * Menghindari ketergantungan pada placeholder serta mendukung autofill browser.
 */
export function FloatingField({
  id,
  name,
  label,
  type = 'text',
  inputMode,
  autoComplete,
  autoCapitalize,
  spellCheck,
  required = false,
  value,
  onChange,
  onFocus,
  inputRef,
  hasError = false,
  describedById,
  disabled = false,
  startIcon,
  endAdornment,
}: FloatingFieldProps) {
  const [isFocused, setIsFocused] = React.useState(false);
  const isRaised = isFocused || value.length > 0;

  return (
    <div
      className={`relative rounded-2xl border bg-white/90 transition-all ${
        hasError
          ? 'border-red-600 ring-3 ring-red-600/15 bg-white'
          : isFocused
            ? 'border-[#0F766E] ring-3 ring-[#0F766E]/18 bg-white shadow-xs'
            : 'border-[#0F766E]/30 hover:border-[#0F766E]/55'
      }`}
    >
      {startIcon && (
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 transition-colors ${
            hasError ? 'text-red-700' : isFocused ? 'text-[#0F766E]' : 'text-[#3D5451]'
          }`}
        >
          {startIcon}
        </span>
      )}

      <input
        ref={inputRef}
        id={id}
        name={name || id}
        type={type}
        inputMode={inputMode}
        autoComplete={autoComplete}
        autoCapitalize={autoCapitalize}
        spellCheck={spellCheck}
        required={required}
        disabled={disabled}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => {
          setIsFocused(true);
          onFocus?.();
        }}
        onBlur={() => setIsFocused(false)}
        aria-invalid={hasError || undefined}
        aria-describedby={describedById}
        className={`peer w-full h-14 bg-transparent rounded-2xl pt-5 pb-1.5 text-sm sm:text-base text-[#061716] focus:outline-hidden disabled:opacity-60 ${
          startIcon ? 'pl-11' : 'pl-4'
        } ${endAdornment ? 'pr-12' : 'pr-4'}`}
      />

      <label
        htmlFor={id}
        className={`pointer-events-none absolute transition-all duration-200 ease-out origin-left select-none peer-[:-webkit-autofill]:top-2 peer-[:-webkit-autofill]:translate-y-0 peer-[:-webkit-autofill]:text-[11px] peer-[:-webkit-autofill]:font-bold peer-[:-webkit-autofill]:tracking-wider peer-[:-webkit-autofill]:uppercase ${
          startIcon ? 'left-11' : 'left-4'
        } ${
          isRaised
            ? 'top-2 translate-y-0 text-[11px] font-bold tracking-wider uppercase'
            : 'top-1/2 -translate-y-1/2 text-sm'
        } ${
          hasError
            ? 'text-red-700'
            : isFocused
              ? 'text-[#0F766E]'
              : isRaised
                ? 'text-[#3D5451]'
                : 'text-[#3D5451]'
        }`}
      >
        {label}
      </label>

      {endAdornment && (
        <div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center">
          {endAdornment}
        </div>
      )}
    </div>
  );
}
