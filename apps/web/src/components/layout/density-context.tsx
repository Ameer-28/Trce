'use client';

import * as React from 'react';

export type Density = 'normal' | 'comfortable' | 'compact';

const DensityContext = React.createContext<Density>('normal');

export function DensityProvider({
  value,
  children,
}: {
  value: Density;
  children: React.ReactNode;
}) {
  return (
    <DensityContext.Provider value={value}>
      <div
        data-density={value}
        className={
          value === 'comfortable'
            ? 'density-comfortable text-base [&_button]:min-h-[48px] [&_a.btn]:min-h-[48px] [&_input]:min-h-[48px] [&_select]:min-h-[48px]'
            : value === 'compact'
              ? 'density-compact text-sm [&_button]:min-h-[36px] [&_input]:min-h-[36px]'
              : 'density-normal text-sm [&_button]:min-h-[40px] [&_input]:min-h-[40px]'
        }
      >
        {children}
      </div>
    </DensityContext.Provider>
  );
}

export function useDensity(): Density {
  return React.useContext(DensityContext);
}
