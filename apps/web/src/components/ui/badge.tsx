import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

export const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium transition-colors border',
  {
    variants: {
      variant: {
        default: 'border-[#061716]/20 bg-[#061716] text-[#FF7A4D] shadow-xs',
        secondary: 'border-[#0F766E]/25 bg-[#E3F3F0] text-[#061716] backdrop-blur-sm',
        outline: 'border-[#0F766E]/35 text-[#061716] bg-white/65 backdrop-blur-sm',
        success: 'border-[#0F766E]/35 bg-[#E3F3F0] text-[#061716] backdrop-blur-sm',
        warning: 'border-amber-300/70 bg-amber-100/80 text-amber-950 backdrop-blur-sm',
        destructive: 'border-red-300/70 bg-red-100/80 text-red-900 backdrop-blur-sm',
        info: 'border-[#0F766E]/25 bg-white/80 text-[#061716] backdrop-blur-sm',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}
