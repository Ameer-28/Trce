import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

export const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 cursor-pointer select-none',
  {
    variants: {
      variant: {
        default:
          'bg-[#0F766E] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_8px_18px_-8px_rgba(15,118,110,0.45)] hover:bg-[#0B5B55] active:bg-[#084742]',
        destructive:
          'bg-red-700 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_8px_18px_-8px_rgba(185,28,28,0.4)] hover:bg-red-800 active:bg-red-900',
        outline:
          'border border-white/80 bg-white/72 backdrop-blur-lg text-[#061716] shadow-[inset_0_1px_0_rgba(255,255,255,0.92),inset_0_-1px_0_rgba(15,118,110,0.14),0_6px_16px_-8px_rgba(6,23,22,0.1)] hover:bg-[#E3F3F0]/70 hover:border-[#0F766E]/45',
        secondary:
          'bg-[#E3F3F0]/85 backdrop-blur-md border border-[#0F766E]/28 text-[#061716] shadow-[inset_0_1px_0_rgba(255,255,255,0.85)] hover:bg-[#D1ECE7]',
        ghost: 'text-[#061716] hover:bg-[#E3F3F0]/75 hover:backdrop-blur-sm',
        link: 'text-[#0F766E] underline-offset-4 hover:underline hover:text-[#0B5B55] p-0 h-auto',
      },
      size: {
        default: 'h-10 px-4 py-2',
        sm: 'h-8 rounded-xl px-3 text-xs',
        lg: 'h-11 rounded-2xl px-6 text-base',
        icon: 'h-10 w-10',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export function Button({
  className,
  variant,
  size,
  asChild: _asChild,
  ref,
  ...props
}: ButtonProps & { ref?: React.Ref<HTMLButtonElement> }) {
  return (
    <button className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />
  );
}
