'use client';

import { createContext, useContext } from 'react';
import type { FeatureNotice } from '../ui/primitives';

export const DashboardNoticeContext = createContext<((notice: FeatureNotice) => void) | null>(null);

export function useDashboardNotice() {
  const onNotice = useContext(DashboardNoticeContext);
  if (!onNotice) throw new Error('Dashboard sections must be rendered within DashboardShell.');
  return onNotice;
}
