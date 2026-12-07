import { DashboardShell } from '@/components/layout/dashboard-shell';
import { DashboardNotFound } from '@/components/dashboard/module-states';
import { Suspense } from 'react';
import '@/app/styles.css';
export default function NotFound() { return <Suspense><DashboardShell><DashboardNotFound /></DashboardShell></Suspense>; }
