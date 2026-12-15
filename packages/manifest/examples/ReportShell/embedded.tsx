import type { ReactNode } from 'react';
import type { ReportPage } from '@artisanpack-ui/behavior';
import { GlobalBar, PageHeader, ReportShell } from '@artisanpack-ui/react';

export default function EmbeddedExample({
  pages,
  children,
}: {
  pages: ReportPage[];
  children: ReactNode;
}) {
  return (
    <ReportShell
      pages={pages}
      label="Analytics reports"
      embedded
      pageHeader={
        <PageHeader title="Analytics" description="Overview of acme.com for the selected period." />
      }
      globalBar={<GlobalBar />}
    >
      {children}
    </ReportShell>
  );
}
