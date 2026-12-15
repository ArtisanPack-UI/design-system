import { useState } from 'react';
import { Chart, DashboardGrid, DashboardWidget, Stat } from '@artisanpack-ui/react';
import type { DashboardLayout, DashboardSize } from '@artisanpack-ui/react';

const sizes: DashboardSize[] = [
  { name: 'tile', w: 3, h: 2, label: 'Tile' },
  { name: 'card', w: 6, h: 3, label: 'Card' },
  { name: 'wide', w: 12, h: 4, label: 'Full width' },
];

const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
const sessions = [{ name: 'Sessions', data: [320, 410, 380, 460, 520] }];

export default function SizesExample() {
  const [layout, setLayout] = useState<DashboardLayout>([
    { id: 'sessions', x: 0, y: 0, w: 3, h: 2, size: 'tile' },
    { id: 'traffic', x: 3, y: 0, w: 6, h: 3, size: 'card' },
  ]);

  return (
    <DashboardGrid
      layout={layout}
      onLayoutChange={setLayout}
      editing
      sizes={sizes}
      label="Analytics"
    >
      <DashboardWidget widgetId="sessions" title="Sessions" sizes={['tile', 'card']}>
        <Stat value="18,930" />
      </DashboardWidget>
      <DashboardWidget
        widgetId="traffic"
        title="Traffic"
        description="Last 30 days"
        sizes={['card', 'wide']}
      >
        <Chart type="line" title="Sessions per day" labels={days} series={sessions} />
      </DashboardWidget>
    </DashboardGrid>
  );
}
