import type { ReactNode } from 'react';
import type { ReportDimension, ReportPage, ReportState } from '@artisanpack-ui/behavior';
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

type State = 'ready' | 'loading' | 'refreshing' | 'stale' | 'empty' | 'error';

// The report state comes from the URL: see the GlobalBar report example.
export default function StandaloneExample({
  state,
  dimensions,
  report,
  onReportChange,
  children,
}: {
  state: State;
  dimensions: ReportDimension[];
  report: ReportState;
  onReportChange: (report: ReportState) => void;
  children: ReactNode;
}) {
  return (
    <ReportShell
      pages={pages}
      groups={[{ id: 'reports', label: 'Reports' }]}
      current="/analytics"
      label="Analytics"
      state={state}
      collapsible
      brand="Analytics"
      globalBar={
        <GlobalBar
          value={report}
          dimensions={dimensions}
          onValueChange={({ state }) => onReportChange(state)}
        />
      }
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
