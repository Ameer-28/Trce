'use client';

import * as React from 'react';

const SIDEBAR_STORAGE_KEY = 'trce-sidebar-collapsed';

/**
 * Persists the desktop sidebar minimized state in localStorage in a hydration-safe way.
 */
export function useSidebarCollapsed(): {
  isCollapsed: boolean;
  handleToggleCollapsed: () => void;
} {
  const [isCollapsed, setIsCollapsed] = React.useState(false);

  React.useEffect(() => {
    try {
      const saved = window.localStorage.getItem(SIDEBAR_STORAGE_KEY);
      if (saved === 'true') {
        setIsCollapsed(true);
      }
    } catch {
      // Ignore storage access errors in restricted browser contexts.
    }
  }, []);

  const handleToggleCollapsed = React.useCallback(() => {
    setIsCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
      } catch {
        // Ignore storage write errors in restricted browser contexts.
      }
      return next;
    });
  }, []);

  return { isCollapsed, handleToggleCollapsed };
}

/**
 * Ensures only the currently active viewport (desktop sidebar vs mobile header)
 * claims the primary `account-menu-button` DOM ID to keep IDs unique and selectors unambiguous.
 */
export function useResponsiveAccountTriggerId(target: 'desktop' | 'mobile'): string {
  const [isDesktop, setIsDesktop] = React.useState(true);

  React.useEffect(() => {
    const media = window.matchMedia('(min-width: 768px)');
    const update = () => setIsDesktop(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  if (target === 'desktop') {
    return isDesktop ? 'account-menu-button' : 'desktop-account-menu-button';
  }
  return isDesktop ? 'mobile-account-menu-button' : 'account-menu-button';
}
