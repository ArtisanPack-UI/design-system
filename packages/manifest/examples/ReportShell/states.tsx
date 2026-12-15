import type { ReactNode } from 'react';
import type { ReportPage } from '@artisanpack-ui/behavior';
import {
  Alert,
  EmptyState,
  ErrorState,
  GlobalBar,
  PageHeader,
  ReportShell,
} from '@artisanpack-ui/react';

type State = 'ready' | 'loading' | 'refreshing' | 'stale' | 'empty' | 'error';

export default function StatesExample({
  pages,
  state,
  children,
}: {
  pages: ReportPage[];
  state: State;
  children: ReactNode;
}) {
  return (
    <ReportShell
      pages={pages}
      state={state}
      label="Analytics"
      globalBar={<GlobalBar />}
      pageHeader={<PageHeader title="Overview" />}
      notice={
        state === 'stale' ? (
          <Alert color="info" title="Still processing the last hour">
            Numbers after 1:00 pm will rise by up to 10% as events finish processing.
          </Alert>
        ) : undefined
      }
      emptyState={<EmptyState title="No visits in this range" />}
      errorState={<ErrorState title="This report couldn’t load" />}
    >
      {children}
    </ReportShell>
  );
}
