import { useState } from 'react';
import { FunnelChart } from '@artisanpack-ui/react';

const steps = [
  { label: 'Viewed pricing', value: 4820, description: 'Page view', time: '4 min' },
  {
    label: 'Started signup',
    value: 1930,
    description: 'Event',
    time: '18 min',
    coverage: '62%',
    coverageLabel:
      'Steps on different days count only for full-consent visitors (62% of traffic). Show details',
  },
  { label: 'Verified email', value: 1210, description: 'Event', time: '1 d 2 h' },
  { label: 'Signup', value: 604, description: 'Event' },
];

export default function RowsExample() {
  const [dropOff, setDropOff] = useState<number | null>(null);
  return (
    <>
      <FunnelChart
        title="Steps and drop-off"
        description="Visitors who reached each step within 7 days of step 1"
        steps={steps}
        strings={{ value: 'Visitors' }}
        onDropOffSelect={({ index }) => setDropOff(index)}
      />
      {/* The app's panel: where the people who dropped off after this step went. */}
      {dropOff !== null && <p>Where people went after step {dropOff + 1}</p>}
    </>
  );
}
