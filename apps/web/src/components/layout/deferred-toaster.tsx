'use client';

import * as React from 'react';
import dynamic from 'next/dynamic';

const SonnerToaster = dynamic(() => import('sonner').then((mod) => mod.Toaster), {
  ssr: false,
});

/**
 * Loads the toast container after initial hydration/idle so public pages do not parse
 * notification code during the critical rendering path.
 */
export function DeferredToaster() {
  const [isReady, setIsReady] = React.useState(false);

  React.useEffect(() => {
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    if (typeof win.requestIdleCallback === 'function') {
      const id = win.requestIdleCallback(() => setIsReady(true), { timeout: 800 });
      return () => win.cancelIdleCallback?.(id);
    }

    const timer = window.setTimeout(() => setIsReady(true), 250);
    return () => window.clearTimeout(timer);
  }, []);

  if (!isReady) return null;
  return <SonnerToaster richColors position="top-right" />;
}
