import { Chart } from '@artisanpack-ui/react';

// Both periods line up by day offset: day 1 of this period against day 1 of the last.
const days = [
  'Tue 1 Dec',
  'Wed 2 Dec',
  'Thu 3 Dec',
  'Fri 4 Dec',
  'Sat 5 Dec',
  'Sun 6 Dec',
  'Mon 7 Dec',
];
const previousDays = [
  'Tue 3 Nov',
  'Wed 4 Nov',
  'Thu 5 Nov',
  'Fri 6 Nov',
  'Sat 7 Nov',
  'Sun 8 Nov',
  'Mon 9 Nov',
];

export default function ComparisonExample() {
  return (
    <Chart
      type="line"
      title="Visitors, this period vs previous"
      labels={days}
      series={[
        { name: '1 – 7 Dec', data: [641, 1131, 767, 699, 681, 562, 526] },
        {
          name: '3 – 9 Nov',
          data: [633, 605, 621, 671, 628, 433, 433],
          comparison: true,
          labels: previousDays,
        },
      ]}
      strings={{ position: 'Day {position} of {count}' }}
      tabular
    />
  );
}
