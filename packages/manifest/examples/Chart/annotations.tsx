import { useState } from 'react';
import { Button, Chart } from '@artisanpack-ui/react';

const days = ['1 Dec', '2 Dec', '3 Dec', '4 Dec', '5 Dec', '6 Dec', '7 Dec', '8 Dec'];

export default function AnnotationsExample() {
  const [open, setOpen] = useState<string[]>([]);
  const [day, setDay] = useState<number | null>(null);
  return (
    <>
      <Chart
        type="area"
        title="Visitors per day"
        description="1–8 Dec 2026 · 2 annotations"
        labels={days}
        series={[{ name: 'Visitors', data: [904, 1412, 1118, null, null, 940, 980, 610] }]}
        annotations={[
          { id: 'deploy-24', at: '1 Dec', title: 'Deploy 2.4', kind: 'deploy' },
          {
            id: 'newsletter',
            at: '2 Dec',
            end: '7 Dec',
            title: 'Newsletter: December launch',
            kind: 'campaign',
          },
        ]}
        gaps={[{ start: '4 Dec', end: '5 Dec' }]}
        processing="8 Dec"
        anomalies={[{ id: 'spike', at: '2 Dec' }]}
        expected={{ low: Array(8).fill(780), high: Array(8).fill(960) }}
        onAnnotationSelect={({ ids }) => setOpen(ids)}
        onAnomalySelect={({ index }) => setDay(index)}
        actions={
          <Button size="xs" variant="outline" color="neutral">
            Add annotation
          </Button>
        }
      />
      {/* The app's panel: the chosen annotations' details, edit and delete. */}
      {open.length > 0 && <p>Showing annotations {open.join(', ')}</p>}
      {/* The app's panel under the chart: why the day was unusual. */}
      {day !== null && <p>Explaining {days[day]}</p>}
    </>
  );
}
