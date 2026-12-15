import type { ReactNode } from 'react';
import type { ReportPage } from '@artisanpack-ui/behavior';
import { Button, GlobalBar, PageHeader, ReportShell } from '@artisanpack-ui/react';

const pages: ReportPage[] = [
  { id: 'overview', label: 'Overview', href: '/analytics', icon: 'house' },
  {
    id: 'acquisition',
    label: 'Acquisition',
    href: '/analytics/acquisition',
    icon: 'trending-up',
    group: 'reports',
    order: 10,
  },
  // Registered by artisanpack-ui/forms.
  {
    id: 'forms',
    label: 'Forms',
    href: '/analytics/forms',
    icon: 'file-text',
    group: 'reports',
    package: 'artisanpack-ui/forms',
  },
  {
    id: 'settings',
    label: 'Settings',
    href: '/analytics/settings',
    icon: 'settings',
    utility: true,
  },
];

export default function StandaloneExample({ children }: { children: ReactNode }) {
  return (
    <ReportShell
      pages={pages}
      groups={[{ id: 'reports', label: 'Reports' }]}
      current="/analytics"
      label="Analytics"
      collapsible
      brand="Analytics"
      globalBar={<GlobalBar />}
      pageHeader={
        <PageHeader
          title="Overview"
          description="How visitors found and used acme.com in the selected period."
        />
      }
      mobileActions={
        <Button variant="outline" size="sm">
          acme.com
        </Button>
      }
    >
      {children}
    </ReportShell>
  );
}
