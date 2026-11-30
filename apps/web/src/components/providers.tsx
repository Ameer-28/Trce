'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SiteSplashLoader } from '@/components/layout/site-splash-loader';
import { SmoothScrollProvider } from '@/components/layout/smooth-scroll-provider';
import { recordVisitedRoute } from '@/lib/breadcrumbs';

function NavigationHistoryTracker() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const search = searchParams.toString();

  useEffect(() => {
    if (!pathname) return;
    recordVisitedRoute(pathname, search ? `?${search}` : '');
  }, [pathname, search]);

  return null;
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 2 * 60 * 1000,
            gcTime: 10 * 60 * 1000,
            retry: 1,
            refetchOnWindowFocus: false,
          },
        },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <SiteSplashLoader />
      <Suspense fallback={null}>
        <NavigationHistoryTracker />
      </Suspense>
      <SmoothScrollProvider>{children}</SmoothScrollProvider>
    </QueryClientProvider>
  );
}
