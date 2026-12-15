import { useState } from 'react';
import { Button, DashboardGrid, DashboardWidget, Stat } from '@artisanpack-ui/react';
import type { DashboardLayout } from '@artisanpack-ui/react';

const allWidgets = [
  { id: 'revenue', title: 'Revenue', description: 'This month', value: '$48,200', change: '+12%' },
  { id: 'orders', title: 'Orders', description: 'This month', value: '1,284', change: '+4%' },
  { id: 'visitors', title: 'Visitors', description: 'Last 7 days', value: '18,930', change: '-2%' },
];

const initial: DashboardLayout = [
  { id: 'revenue', x: 0, y: 0, w: 4, h: 4, size: 'm' },
  { id: 'orders', x: 4, y: 0, w: 4, h: 4, size: 'm' },
  { id: 'visitors', x: 8, y: 0, w: 4, h: 4, size: 'm' },
];

export default function EditableExample() {
  // Load it per user and save it in onLayoutChange.
  const [layout, setLayout] = useState(initial);
  const [editing, setEditing] = useState(false);
  // Removing a widget is the app's call: drop it from what you render.
  const [widgets, setWidgets] = useState(allWidgets);
  const remove = (id: string) => setWidgets((current) => current.filter((w) => w.id !== id));

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <Button variant={editing ? 'solid' : 'outline'} onClick={() => setEditing(!editing)}>
          {editing ? 'Done' : 'Edit dashboard'}
        </Button>
      </div>
      <DashboardGrid
        layout={layout}
        onLayoutChange={setLayout}
        onRemove={remove}
        editing={editing}
        label="Store overview"
      >
        {widgets.map((widget) => (
          <DashboardWidget
            key={widget.id}
            widgetId={widget.id}
            title={widget.title}
            description={widget.description}
          >
            <Stat value={widget.value} change={widget.change} />
          </DashboardWidget>
        ))}
      </DashboardGrid>
    </div>
  );
}
