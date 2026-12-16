import { useState } from 'react';
import { GlobalBar } from '@artisanpack-ui/react';
import { parseReportState, type ReportState } from '@artisanpack-ui/behavior';

// Eight filters, and bots included through a package's own parameter.
const initial = parseReportState(
  '?site=acme-com&range=28d&tz=America%2FChicago&cmp=previous' +
    '&f=country:is:US&f=device:is:mobile&f=source:is:google.com&f=page:contains:%2Fdocs' +
    '&f=browser:is_not:Safari&f=campaign:is:spring-sale&f=goal:completed:Signup&f=entry:is:%2Fpricing' +
    '&bots=include',
);

export default function ModeExample() {
  const [report, setReport] = useState<ReportState>(initial);
  const botsIncluded = report.params.some(([key, value]) => key === 'bots' && value === 'include');

  return (
    <GlobalBar
      value={report}
      timeZoneLabel="America/Chicago · UTC−06:00"
      onValueChange={({ state }) => setReport(state)}
      mode={
        botsIncluded
          ? {
              label: 'Bots included.',
              description: '9,870 bot sessions are counted in every number on this page.',
              action: 'Exclude bots',
              icon: 'bot',
            }
          : undefined
      }
      onModeExit={() =>
        setReport({ ...report, params: report.params.filter(([key]) => key !== 'bots') })
      }
    />
  );
}
