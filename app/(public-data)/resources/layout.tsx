import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({ title: 'Study resources', description: 'Tools to prepare for government exams, including the GATE score estimator.', path: '/resources' });

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
