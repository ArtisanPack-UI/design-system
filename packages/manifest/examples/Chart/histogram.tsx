import { Chart } from '@artisanpack-ui/react';

// Buckets are ordinary categories: the app bins the scores, so the table view agrees.
const buckets = [
  '0–9',
  '10–19',
  '20–29',
  '30–39',
  '40–49',
  '50–59',
  '60–69',
  '70–79',
  '80–89',
  '90–99',
];

export default function HistogramExample() {
  return (
    <Chart
      type="bar"
      title="Score distribution"
      description="Sessions by bot score. 70 or more is a bot."
      labels={buckets}
      series={[
        { name: 'Sessions', data: [14200, 4100, 2300, 1500, 1100, 900, 412, 1310, 2900, 5660] },
      ]}
      threshold={{
        at: '70–79',
        label: 'Threshold 70',
        below: 'Counted as human',
        above: 'Counted as bot',
      }}
      band={{ start: '60–69', label: 'Borderline 60–69' }}
      patterns
      tabular
    />
  );
}
