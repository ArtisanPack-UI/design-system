import type { ReactNode } from 'react';
import type { ReportDimension, ReportPage, ReportState } from '@artisanpack-ui/behavior';
import { GlobalBar, PageHeader, ReportShell } from '@artisanpack-ui/react';

export default function EmbeddedExample({
  pages,
  dimensions,
  report,
  onReportChange,
  children,
}: {
  pages: ReportPage[];
  dimensions: ReportDimension[];
  report: ReportState;
  onReportChange: (report: ReportState) => void;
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
      globalBar={
        <GlobalBar
          value={report}
          dimensions={dimensions}
          onValueChange={({ state }) => onReportChange(state)}
        />
      }
    >
      {children}
    </ReportShell>
  );
}
