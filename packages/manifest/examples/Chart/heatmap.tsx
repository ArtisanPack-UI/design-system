import { Chart } from '@artisanpack-ui/react';

const hours = Array.from({ length: 24 }, (_, hour) => String(hour));
const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function HeatmapExample({ visits }: { visits: number[][] }) {
  return (
    <Chart
      type="heatmap"
      title="When visitors arrive"
      description="Visitors per hour, site time"
      labels={hours}
      series={weekdays.map((name, day) => ({ name, data: visits[day] ?? [] }))}
      tabular
    />
  );
}
