import * as React from 'react';
import { cn } from '@/lib/utils';

export type InputProps = React.InputHTMLAttributes<HTMLInputElement>;

export function Input({
  className,
  type,
  ref,
  ...props
}: InputProps & { ref?: React.Ref<HTMLInputElement> }) {
  return (
    <input
      type={type}
      className={cn(
        'flex h-10 w-full rounded-xl border border-[#0F766E]/26 bg-white/76 backdrop-blur-lg px-3.5 py-2 text-sm text-[#061716] shadow-[inset_0_1px_1px_rgba(255,255,255,0.9),inset_0_-1px_1px_rgba(15,118,110,0.08)] placeholder:text-[#4D6662] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] focus-visible:border-[#0F766E] focus-visible:bg-white/90 disabled:cursor-not-allowed disabled:opacity-50 transition-all',
        className,
      )}
      ref={ref}
      {...props}
    />
  );
}
