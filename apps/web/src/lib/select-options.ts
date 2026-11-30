import * as React from 'react';

export interface SelectOptionItem {
  value: string;
  label: string;
  disabled: boolean;
}

export interface SelectMenuPosition {
  top: number;
  left: number;
  width: number;
  openUpward: boolean;
}

function getNodeText(node: React.ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') {
    return String(node);
  }
  if (Array.isArray(node)) {
    return node.map(getNodeText).join('');
  }
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) {
    return getNodeText(node.props.children);
  }
  return '';
}

/**
 * Extracts flat SelectOptionItem[] from standard `<option>` / `<optgroup>` JSX children
 * so custom frosted dropdowns stay drop-in compatible with native `<select>` callers.
 */
export function extractSelectOptions(children: React.ReactNode): SelectOptionItem[] {
  const options: SelectOptionItem[] = [];

  React.Children.forEach(children, (child) => {
    if (!React.isValidElement(child)) return;

    if (child.type === 'option') {
      const props = child.props as React.OptionHTMLAttributes<HTMLOptionElement>;
      const label = getNodeText(props.children).trim();
      const rawValue = props.value ?? label;
      options.push({
        value: String(rawValue),
        label: label || String(rawValue),
        disabled: Boolean(props.disabled),
      });
      return;
    }

    if (child.type === 'optgroup') {
      const groupProps = child.props as React.OptgroupHTMLAttributes<HTMLOptGroupElement>;
      options.push(...extractSelectOptions(groupProps.children));
      return;
    }

    const fallbackProps = child.props as { children?: React.ReactNode };
    if (fallbackProps.children) {
      options.push(...extractSelectOptions(fallbackProps.children));
    }
  });

  return options;
}

export function computeSelectMenuPosition(rect: DOMRect): SelectMenuPosition {
  const spaceBelow = window.innerHeight - rect.bottom;
  const spaceAbove = rect.top;
  const openUpward = spaceBelow < 220 && spaceAbove > spaceBelow;
  return {
    top: openUpward ? rect.top - 6 : rect.bottom + 6,
    left: rect.left,
    width: Math.max(rect.width, 168),
    openUpward,
  };
}

export function getNextSelectHighlightIndex(
  key: string,
  currentIndex: number,
  total: number,
): number | null {
  if (total === 0) return null;
  if (key === 'ArrowDown') return (currentIndex + 1) % total;
  if (key === 'ArrowUp') return (currentIndex - 1 + total) % total;
  if (key === 'Home') return 0;
  if (key === 'End') return total - 1;
  return null;
}
