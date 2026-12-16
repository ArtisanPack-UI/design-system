import { useEffect, useState } from 'react';
import { GlobalBar } from '@artisanpack-ui/react';
import {
  parseReportState,
  pushReportState,
  reportToday,
  type ReportDimension,
  type ReportState,
} from '@artisanpack-ui/behavior';

const dimensions: ReportDimension[] = [
  {
    key: 'country',
    label: 'Country',
    group: 'Audience',
    values: [
      { value: 'US', label: 'United States' },
      { value: 'DE', label: 'Germany' },
    ],
  },
  { key: 'device', label: 'Device', group: 'Audience' },
  { key: 'page', label: 'Page', group: 'Content', type: 'url' },
];

export default function ReportExample() {
  // On the server there is no window: pass the request's query string instead.
  const [report, setReport] = useState<ReportState>(() =>
    parseReportState(typeof window === 'undefined' ? '' : window.location.search, { dimensions }),
  );

  // Back and Forward restore the state the URL holds.
  useEffect(() => {
    const onPop = () => setReport(parseReportState(window.location.search, { dimensions }));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  return (
    <GlobalBar
      value={report}
      dimensions={dimensions}
      today={reportToday(report.timeZone)}
      timeZoneLabel="America/Chicago · UTC−06:00"
      onValueChange={({ state }) => {
        setReport(state);
        pushReportState(state);
      }}
    />
  );
}
