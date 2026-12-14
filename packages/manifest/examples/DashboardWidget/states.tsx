import { useState } from 'react';
import { Button, DashboardGrid, DashboardWidget, EmptyState } from '@artisanpack-ui/react';
import type { DashboardLayout } from '@artisanpack-ui/react';

export default function StatesExample() {
  const [layout, setLayout] = useState<DashboardLayout>([
    { id: 'revenue', x: 0, y: 0, w: 4, h: 4, size: 'm' },
    { id: 'goals', x: 4, y: 0, w: 4, h: 4, size: 'm' },
    { id: 'orders', x: 8, y: 0, w: 4, h: 4, size: 'm' },
  ]);

  return (
    <DashboardGrid layout={layout} onLayoutChange={setLayout} label="Store overview">
      <DashboardWidget widgetId="revenue" title="Revenue" loading />
      <DashboardWidget
        widgetId="goals"
        title="Goals"
        empty
        emptyState={
          <EmptyState title="No goals yet" actions={<Button size="sm">Add a goal</Button>} />
        }
      />
      <DashboardWidget
        widgetId="orders"
        title="Orders"
        error="Couldn't load orders."
        footer={
          <Button size="sm" variant="ghost">
            Try again
          </Button>
        }
      />
    </DashboardGrid>
  );
}
