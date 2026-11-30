'use client';

import * as React from 'react';
import { LiquidGlassAuthView } from '@/features/auth/components/liquid-glass-auth-view';

export default function LoginPage() {
  return <LiquidGlassAuthView initialMode="login" />;
}
