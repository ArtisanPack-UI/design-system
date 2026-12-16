import { useState } from 'react';
import { Navbar, SegmentedControl } from '@artisanpack-ui/react';

const ranges = [
  { value: '7d', label: '7 days' },
  { value: '28d', label: '28 days' },
  { value: '90d', label: '90 days' },
];

// photo is an app-controlled URL; JSON.stringify quotes and escapes it as one CSS string.
export default function GlassExample({ photo }: { photo: string }) {
  const [range, setRange] = useState('28d');

  return (
    <div
      style={{
        position: 'relative',
        backgroundImage: `url(${JSON.stringify(photo)})`,
        backgroundSize: 'cover',
      }}
    >
      <div style={{ position: 'absolute', inset: 0, background: 'var(--apui-backdrop-scrim)' }} />
      <Navbar
        surface="glass-subtle"
        style={{ position: 'relative' }}
        brand="Reports"
        actions={
          <SegmentedControl
            hideLabel
            label="Range"
            options={ranges}
            value={range}
            onValueChange={(value) => setRange(String(value))}
          />
        }
      />
    </div>
  );
}
