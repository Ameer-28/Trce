'use client';

import * as React from 'react';
import { ChevronDown } from 'lucide-react';
import { extractSelectOptions } from '@/lib/select-options';
import { useSelectDropdown } from '@/lib/use-select-dropdown';
import { cn } from '@/lib/utils';
import { SelectMenu } from './select-menu';

export type SelectProps = React.SelectHTMLAttributes<HTMLSelectElement>;

export function Select({
  id,
  name,
  className,
  children,
  value,
  defaultValue,
  onChange,
  onBlur,
  disabled,
  required,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  'aria-describedby': ariaDescribedBy,
  'aria-invalid': ariaInvalid,
  ref,
  ...rest
}: SelectProps & { ref?: React.Ref<HTMLSelectElement> }) {
  const options = React.useMemo(() => extractSelectOptions(children), [children]);
  const isControlled = value !== undefined;
  const [internalValue, setInternalValue] = React.useState<string>(() =>
    defaultValue !== undefined ? String(defaultValue) : (options[0]?.value ?? ''),
  );

  const nativeRef = React.useRef<HTMLSelectElement | null>(null);
  const listboxId = React.useId();

  const assignNativeRef = React.useCallback(
    (node: HTMLSelectElement | null) => {
      nativeRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref && typeof ref === 'object') ref.current = node;
    },
    [ref],
  );

  React.useLayoutEffect(() => {
    if (!isControlled && nativeRef.current) {
      const domVal = nativeRef.current.value;
      if (domVal !== '' && domVal !== internalValue) setInternalValue(domVal);
    }
  }, [isControlled, internalValue, options]);

  const currentValue = isControlled ? String(value ?? '') : internalValue;
  const selectedOption = options.find((opt) => opt.value === currentValue) ?? options[0] ?? null;

  const dropdown = useSelectDropdown({
    options,
    currentValue,
    disabled,
  });

  const commitSelection = (nextVal: string) => {
    const selectEl = nativeRef.current;
    if (!isControlled) setInternalValue(nextVal);
    if (selectEl) {
      selectEl.value = nextVal;
      onChange?.({
        target: selectEl,
        currentTarget: selectEl,
        type: 'change',
      } as React.ChangeEvent<HTMLSelectElement>);
    }
    dropdown.setIsOpen(false);
    dropdown.triggerRef.current?.focus();
  };

  return (
    <div className="relative w-full">
      <select
        ref={assignNativeRef}
        name={name}
        required={required}
        disabled={disabled}
        tabIndex={-1}
        aria-hidden="true"
        value={isControlled ? currentValue : undefined}
        defaultValue={!isControlled ? internalValue : undefined}
        onChange={onChange}
        onBlur={onBlur}
        className="sr-only pointer-events-none"
        {...rest}
      >
        {children}
      </select>

      <button
        ref={dropdown.triggerRef}
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={dropdown.isOpen}
        aria-controls={listboxId}
        aria-activedescendant={
          dropdown.isOpen ? `${listboxId}-opt-${dropdown.highlightedIdx}` : undefined
        }
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        aria-describedby={ariaDescribedBy}
        aria-invalid={ariaInvalid}
        disabled={disabled}
        onClick={() => (dropdown.isOpen ? dropdown.setIsOpen(false) : dropdown.openMenu())}
        onKeyDown={(e) => dropdown.handleKeyDown(e, commitSelection)}
        onBlur={() => {
          if (!dropdown.isOpen && nativeRef.current) {
            onBlur?.({
              target: nativeRef.current,
              type: 'blur',
            } as React.FocusEvent<HTMLSelectElement>);
          }
        }}
        className={cn(
          'flex min-h-10 w-full items-center justify-between gap-2 rounded-xl border border-[#0F766E]/28 bg-white/75 backdrop-blur-md px-3.5 py-2 text-left text-sm text-[#061716] shadow-xs transition-all cursor-pointer hover:bg-white/95 hover:border-[#0F766E]/55 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#0F766E] focus-visible:border-[#0F766E] disabled:cursor-not-allowed disabled:opacity-50',
          dropdown.isOpen && 'border-[#0F766E] bg-white/95 ring-2 ring-[#0F766E]/15',
          className,
        )}
      >
        <span className="truncate">{selectedOption?.label ?? 'Pilih opsi...'}</span>
        <ChevronDown
          aria-hidden="true"
          className={cn(
            'h-4 w-4 shrink-0 text-[#3D5451] transition-transform duration-200',
            dropdown.isOpen && 'rotate-180 text-[#0F766E]',
          )}
        />
      </button>

      {dropdown.isOpen && dropdown.menuPos && (
        <SelectMenu
          listboxId={listboxId}
          ariaLabel={ariaLabel}
          menuPos={dropdown.menuPos}
          options={options}
          currentValue={currentValue}
          highlightedIdx={dropdown.highlightedIdx}
          listRef={dropdown.listRef}
          onHighlight={dropdown.setHighlightedIdx}
          onSelect={commitSelection}
        />
      )}
    </div>
  );
}
